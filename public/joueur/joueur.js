const socket = io();
const parametres = new URLSearchParams(location.search);
const modeDev = parametres.has('dev');
// Avec ?dev, chaque onglet est un joueur distinct.
const stockage = modeDev || parametres.has('demo') ? sessionStorage : localStorage;
const codeUrl = (parametres.get('code') || '').toUpperCase();

const formulaire = document.getElementById('formulaire');
const champCode = document.getElementById('code');
const champPseudo = document.getElementById('pseudo');
const messageErreur = document.getElementById('message-erreur');
const bandeau = document.getElementById('bandeau-reconnexion');
const boutonEntrer = formulaire.querySelector('button[type="submit"]');

// Code de la salle qu'on essaie de rejoindre, mémorisé une fois dedans.
let codeEnCours = '';
// Vrai quand ce code vient du QR code ou de la mémoire, et non de la saisie.
let codeNonSaisi = false;

// Étape affichée, renvoyée avec « Suivant » : le serveur ignore un « Suivant »
// d'une étape déjà passée (double appui).
let etapeRecue = '';

function envoyerSuivant() {
  socket.emit('hote:suivant', { etape: etapeRecue });
}

// Une phrase parmi plusieurs, choisie d'après l'étape : la même pendant tout l'écran
// (chaque état reçu redessine), une autre à l'étape suivante.
function phraseDuMoment(phrases, etape) {
  let somme = 0;
  for (const lettre of etape) somme += lettre.charCodeAt(0);
  return phrases[somme % phrases.length];
}

// Quiz, Estimation et Même réponse, quand le joueur n'a pas répondu à temps.
const PHRASES_SANS_REPONSE = [
  'Temps écoulé. Comme mes rêves de jeunesse.',
  'Pas de réponse. Un choix, en soi.',
  'Trop tard. La question ne t\'a pas attendu.',
];

// Android seulement : iOS ne connaît pas navigator.vibrate. Chrome refuse
// (avec une erreur en console) tant que la page n'a pas été touchée.
function vibrer(dureeMs) {
  if (!navigator.vibrate) return;
  if (navigator.userActivation && !navigator.userActivation.hasBeenActive) return;
  navigator.vibrate(dureeMs);
}

// Retour immédiat à l'appui, purement visuel : le prochain joueur:etat
// redessine l'écran, que le serveur ait accepté l'appui ou non.
function marquerAppui(bouton) {
  vibrer(30);
  bouton.classList.add('appuye');
  bouton.parentElement.classList.add('appui-en-cours');
}

// Pour les boutons « Valider » des saisies.
function marquerEnvoi(bouton) {
  vibrer(30);
  bouton.disabled = true;
  bouton.classList.add('envoi-en-cours');
}

function relacherAppuis() {
  for (const bouton of document.querySelectorAll('.appuye')) bouton.classList.remove('appuye');
  for (const liste of document.querySelectorAll('.appui-en-cours')) liste.classList.remove('appui-en-cours');
  for (const bouton of document.querySelectorAll('.envoi-en-cours')) {
    bouton.classList.remove('envoi-en-cours');
    bouton.disabled = false;
  }
}

// Une vibration à l'arrivée sur un résultat, la même que l'on ait gagné ou perdu :
// elle ne doit rien révéler au voisin avant la TV.
const ECRANS_RESULTAT = ['resultat', 'fin_manche', 'bilan'];
let ecranPrecedent = '';

function vibrerAuResultat(ecran) {
  if (ECRANS_RESULTAT.includes(ecran) && ecran !== ecranPrecedent) vibrer(120);
  ecranPrecedent = ecran;
}

// Arrivé par le QR code, le code est déjà bon : il ne reste que le pseudo à taper.
function demanderLeCode(oui) {
  document.getElementById('saisie-code').hidden = !oui;
  document.getElementById('autre-code').hidden = oui;
  document.getElementById('accroche').textContent = oui
    ? 'Regarde la TV : le code est dessus.'
    : 'Il ne manque que toi.';
  // Les quatre lettres de la TV, pour vérifier qu'on entre dans la bonne salle.
  const code = document.getElementById('code-salle');
  code.hidden = oui;
  code.replaceChildren(...[...codeUrl].map((lettre) => Object.assign(document.createElement('span'), { textContent: lettre })));
}

demanderLeCode(codeUrl.length !== 4);
document.getElementById('autre-code').addEventListener('click', () => {
  demanderLeCode(true);
  champCode.focus();
});
document.getElementById('parade').innerHTML = [1, 4, 2, 5, 10, 7, 3, 8, 6, 9].map((numero) => animalSvg(numero, 'ravi')).join('');

champCode.value = codeUrl;
champPseudo.value = stockage.getItem('pseudo') || '';

// On reprend sa place seulement si on revient dans la même salle
// (un QR code d'une autre salle l'emporte sur le souvenir).
function salleMemorisee() {
  const code = stockage.getItem('codeSalle');
  if (!code || (codeUrl && codeUrl !== code)) return null;
  return {
    code,
    pseudo: stockage.getItem('pseudo'),
    id: stockage.getItem('idJoueur'),
    cle: stockage.getItem('cleJoueur'),
  };
}

function oublierSalle() {
  for (const nom of ['codeSalle', 'pseudo', 'idJoueur', 'cleJoueur']) stockage.removeItem(nom);
}

// À chaque (re)connexion du socket, y compris au chargement de la page. Au chargement,
// on attend les scripts des modes : l'état reçu en réponse a besoin de leurs écrans.
socket.on('connect', () => {
  bandeau.hidden = true;
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', reprendreSalle, { once: true });
  else reprendreSalle();
});

function reprendreSalle() {
  const memoire = salleMemorisee();
  if (!memoire) return;
  codeEnCours = memoire.code;
  codeNonSaisi = true;
  socket.emit('joueur:rejoindre', memoire);
}

socket.on('disconnect', () => {
  bandeau.hidden = false;
});

formulaire.addEventListener('submit', (evenement) => {
  evenement.preventDefault();
  messageErreur.hidden = true;
  codeEnCours = champCode.value.trim().toUpperCase();
  codeNonSaisi = codeEnCours === codeUrl;
  // Réactivé à la réponse du serveur : un double appui ne crée pas deux joueurs.
  boutonEntrer.disabled = true;
  socket.emit('joueur:rejoindre', { code: codeEnCours, pseudo: champPseudo.value });
});

if (modeDev) {
  document.getElementById('outils-dev').hidden = false;
  for (const bouton of document.querySelectorAll('[data-couper]')) {
    bouton.addEventListener('click', () => {
      socket.disconnect();
      setTimeout(() => socket.connect(), Number(bouton.dataset.couper));
    });
  }
}

document.getElementById('bouton-lancer').addEventListener('click', () => {
  socket.emit('hote:lancer', { annonce: true });
});

document.getElementById('bouton-rejouer').addEventListener('click', () => {
  socket.emit('hote:rejouer', { annonce: true });
});

document.getElementById('bouton-nouvelle-aventure').addEventListener('click', () => {
  socket.emit('hote:rejouer', { annonce: true });
});

document.getElementById('bouton-suivant-fin').addEventListener('click', envoyerSuivant);

for (const bouton of document.querySelectorAll('.bouton-changer-format')) {
  bouton.addEventListener('click', () => socket.emit('hote:changerFormat'));
}

// Format reçu du serveur, que l'hôte modifie. Les bornes sont vérifiées par le serveur :
// ici, elles ne servent qu'à griser − et +.
const JEUX_MIN = 2;
const JEUX_MAX = 15;
let formatRecu = { type: 'petite', jeux: 5, duree: 'moyenne' };

function configurerFormat(changement) {
  socket.emit('hote:configurer', { ...formatRecu, ...changement });
}

// « Jeu unique » n'a rien à régler : on passe tout de suite au choix du jeu.
for (const bouton of document.querySelectorAll('[data-format]')) {
  bouton.addEventListener('click', () => {
    configurerFormat({ type: bouton.dataset.format });
    if (bouton.dataset.format === 'petite') socket.emit('hote:validerFormat');
  });
}

for (const bouton of document.querySelectorAll('[data-duree]')) {
  bouton.addEventListener('click', () => configurerFormat({ duree: bouton.dataset.duree }));
}

document.getElementById('jeux-moins').addEventListener('click', () => {
  configurerFormat({ jeux: formatRecu.jeux - 1 });
});

document.getElementById('jeux-plus').addEventListener('click', () => {
  configurerFormat({ jeux: formatRecu.jeux + 1 });
});

document.getElementById('bouton-demarrer').addEventListener('click', () => {
  socket.emit('hote:validerFormat');
});

// Réglages du mode (thèmes du quiz, format du blind test), que l'hôte modifie.
const panneauReglages = document.getElementById('panneau-reglages');

// Un bouton « Changer » en salle d'attente, un autre au tableau.
for (const bouton of document.querySelectorAll('.bouton-reglages')) {
  bouton.addEventListener('click', () => {
    panneauReglages.hidden = false;
    // Pendant l'explication, le jeu attend que le panneau soit refermé.
    socket.emit('hote:retenir', true);
  });
}

document.getElementById('fermer-reglages').addEventListener('click', () => {
  panneauReglages.hidden = true;
  socket.emit('hote:retenir', false);
});

const confirmation = document.getElementById('confirmation');

document.getElementById('bouton-terminer').addEventListener('click', () => {
  confirmation.hidden = false;
});

// Le menu de l'hôte : quel que soit le bouton touché, il se referme.
const menuHote = document.getElementById('menu-hote');
const boutonMenu = document.getElementById('bouton-menu');
boutonMenu.addEventListener('click', () => { menuHote.hidden = false; });
menuHote.addEventListener('click', () => { menuHote.hidden = true; });

document.getElementById('bouton-pause').addEventListener('click', () => socket.emit('hote:pause'));
document.getElementById('reprendre').addEventListener('click', () => socket.emit('hote:reprendre'));
document.getElementById('ouvrir-scores').addEventListener('click', () => {
  const liste = document.getElementById('scores-pause');
  liste.hidden = !liste.hidden;
});

// Envoyé quand l'hôte quitte le champ (ou valide) ; une valeur impossible est remise comme avant.
const SCORE_MAX = 999999;
document.getElementById('scores-pause').addEventListener('change', (evenement) => {
  const champ = evenement.target;
  const score = Number(champ.value);
  if (champ.value === '' || !Number.isInteger(score) || score < 0 || score > SCORE_MAX) {
    champ.value = champ.dataset.score;
    return;
  }
  socket.emit('hote:modifierScore', { joueurId: champ.dataset.joueur, score });
});

document.getElementById('terminer-pause').addEventListener('click', () => {
  confirmation.hidden = false;
});

document.getElementById('annuler-terminer').addEventListener('click', () => {
  confirmation.hidden = true;
});

document.getElementById('confirmer-terminer').addEventListener('click', () => {
  confirmation.hidden = true;
  socket.emit('hote:terminer');
});

socket.on('erreur', (erreur) => {
  boutonEntrer.disabled = false;
  if (erreur.code === 'salle_introuvable' || erreur.code === 'exclu') oublierSalle();
  fermerExclusion();
  // Exclu par l'hôte : le code reste écrit, mais c'est au joueur de redemander à entrer.
  if (erreur.code === 'exclu') champCode.value = codeEnCours;
  document.getElementById('entete').hidden = true;
  document.getElementById('voile-pause').hidden = true;
  menuHote.hidden = true;
  confirmation.hidden = true;
  panneauReglages.hidden = true;
  afficherEcran('rejoindre');
  const partieDisparue = erreur.code === 'salle_introuvable' && codeNonSaisi;
  if (partieDisparue) oublierCodeUrl();
  messageErreur.textContent = partieDisparue
    ? 'Cette partie n\'existe plus. Scanne le nouveau QR code sur la TV. Rien n\'est éternel.'
    : erreur.message;
  messageErreur.hidden = false;
});

// Après un redémarrage du serveur, l'ancien code (QR ou mémoire) ne marche plus :
// on vide le champ et on le retire de l'URL, pour qu'on rescanne au lieu de réessayer.
function oublierCodeUrl() {
  demanderLeCode(true);
  champCode.value = '';
  codeNonSaisi = false;
  const url = new URL(location.href);
  url.searchParams.delete('code');
  history.replaceState(null, '', url);
}

// Écrans communs à tous les modes.
const affichagesCommuns = {
  attente: afficherAttente,
  attente_question: () => {},
  fin: afficherFin,
  tableau: afficherTableau,
  grandGagnant: afficherGrandGagnant,
};

// Écrans propres à chaque mode. Remplis par /joueur/modes/<mode>.js.
const modesJoueur = {};

socket.on('joueur:etat', (vue) => {
  habillerAnimaux(vue.tenues);
  // Pendant que la roue tourne, la couleur ne doit pas trahir le jeu tiré.
  const horsJeu = ['attente', 'fin', 'tableau', 'grandGagnant'].includes(vue.ecran) || vue.annonce?.etape === 'roue';
  changerMonde(horsJeu ? 'soiree' : mondeDuJeu(vue.mode));
  boutonEntrer.disabled = false;
  etapeRecue = vue.etape;
  stockage.setItem('idJoueur', vue.id);
  stockage.setItem('cleJoueur', vue.cle);
  stockage.setItem('codeSalle', codeEnCours);
  stockage.setItem('pseudo', vue.pseudo);
  afficherEntete(vue);
  relacherAppuis();
  vibrerAuResultat(vue.ecran);
  if (!['attente', 'tableau', 'avant_jeu'].includes(vue.ecran)) panneauReglages.hidden = true;
  if (affichagesCommuns[vue.ecran]) {
    afficherEcran(vue.ecran);
    affichagesCommuns[vue.ecran](vue);
  } else {
    afficherEcran(`${vue.mode}-${vue.ecran}`);
    modesJoueur[vue.mode][vue.ecran](vue);
  }
  garderEcranAllume();
});

function afficherEntete(vue) {
  document.getElementById('entete').hidden = false;
  document.getElementById('ma-pastille').style.setProperty('--couleur', `var(--joueur-${vue.couleur})`);
  document.getElementById('mon-pseudo-entete').textContent = vue.pseudo;
  // En pause, « Terminer » passe dans le menu de pause.
  document.getElementById('bouton-pause').hidden = !vue.peutTerminer || vue.pause;
  document.getElementById('bouton-terminer').hidden = !vue.peutTerminer || vue.pause;
  if (!vue.peutTerminer) confirmation.hidden = true;
  afficherPause(vue);
  afficherExclusion(vue);
  boutonMenu.hidden = [...menuHote.querySelectorAll('.bouton')].every((bouton) => bouton.hidden);
  if (boutonMenu.hidden || vue.pause) menuHote.hidden = true;
}

// Par-dessus l'écran du jeu, qui reste tel quel pour la reprise.
function afficherPause(vue) {
  document.getElementById('voile-pause').hidden = !vue.pause;
  document.getElementById('menu-pause').hidden = !vue.estHote;
  document.getElementById('texte-pause').textContent = vue.estHote
    ? 'Le chrono attend. Toi aussi, apparemment.'
    : 'L\'hôte a tout arrêté. Profites-en pour respirer.';
  if (!vue.pause) document.getElementById('scores-pause').hidden = true;
  if (vue.scoresPause) afficherScoresPause(vue.scoresPause);
}

// Une ligne par joueur, avec son score dans un champ. Pendant une saisie, la liste
// n'est pas reconstruite, pour ne pas effacer ce que l'hôte tape.
function afficherScoresPause(scores) {
  const liste = document.getElementById('scores-pause');
  if (liste.contains(document.activeElement)) return;
  liste.replaceChildren(...scores.map((joueur) => {
    const ligne = document.createElement('li');
    const pastilleJoueur = document.createElement('span');
    pastilleJoueur.className = 'pastille';
    pastilleJoueur.style.setProperty('--couleur', `var(--joueur-${joueur.couleur})`);
    const pseudo = document.createElement('span');
    pseudo.className = 'pseudo-candidat';
    pseudo.textContent = joueur.pseudo;
    const champ = document.createElement('input');
    Object.assign(champ, { type: 'number', inputMode: 'numeric', min: 0, max: SCORE_MAX, step: 1 });
    champ.value = joueur.score;
    champ.dataset.joueur = joueur.id;
    champ.dataset.score = joueur.score;
    champ.setAttribute('aria-label', `Score de ${joueur.pseudo}`);
    ligne.append(pastilleJoueur, pseudo, champ);
    return ligne;
  }));
}

// Wake Lock : l'écran reste allumé pendant la partie. Il ne marche qu'en HTTPS
// et le navigateur le relâche quand la page passe en arrière-plan.
let verrouEcran = null;

async function garderEcranAllume() {
  if (verrouEcran || !navigator.wakeLock || document.visibilityState !== 'visible') return;
  verrouEcran = 'demande en cours';
  try {
    verrouEcran = await navigator.wakeLock.request('screen');
    verrouEcran.addEventListener('release', () => { verrouEcran = null; });
  } catch {
    verrouEcran = null;
  }
}

document.addEventListener('visibilitychange', () => {
  if (!document.getElementById('entete').hidden) garderEcranAllume();
});

function afficherEcran(nom) {
  for (const ecran of document.querySelectorAll('main')) {
    ecran.hidden = ecran.dataset.ecran !== nom;
  }
}

// L'hôte passe par deux étapes : le format (puis « Démarrer »), puis le mode et ses options.
// Les autres voient le format et le mode choisi une fois le format validé.
function afficherAttente(vue) {
  document.getElementById('mon-pseudo').textContent = vue.pseudo;
  document.getElementById('grande-pastille').style.setProperty('--couleur', `var(--joueur-${vue.couleur})`);
  document.getElementById('est-hote').hidden = !vue.estHote;
  document.getElementById('attente-hote').hidden = vue.estHote;
  const etapeFormat = vue.estHote && !vue.formatValide;
  const etapeMode = vue.estHote && vue.formatValide;
  document.getElementById('etape-mode').hidden = !etapeMode;
  // Une fois au choix du jeu, son animal et la phrase de bienvenue laissent la place aux jeux.
  document.querySelector('main[data-ecran="attente"]').classList.toggle('choix-du-jeu', etapeMode);
  document.getElementById('changer-format-attente').hidden = !etapeMode;
  const boutonLancer = document.getElementById('bouton-lancer');
  boutonLancer.hidden = !etapeMode;
  boutonLancer.disabled = !vue.assezDeJoueurs;
  afficherModes('attente', vue);
  afficherChoixManuel('attente', etapeMode, vue);
  afficherFormat(vue);
  afficherReglages(vue);
  document.getElementById('reglage-format').hidden = !etapeFormat;
  document.getElementById('format-choisi').hidden = !vue.formatValide;
  if (!vue.formatValide) {
    document.querySelector('main[data-ecran="attente"] .mode-choisi').hidden = true;
    document.querySelector('main[data-ecran="attente"] .reglages-choisis').hidden = true;
  }
}

// En salle d'attente et au tableau : l'hôte les change (onglet « Options »), les autres les voient.
// Chaque mode remplit sa section du panneau (remplirReglages de joueur/modes/<mode>.js).
function afficherReglages(vue) {
  const ecran = document.querySelector(`main[data-ecran="${vue.ecran}"]`);
  const texte = ecran.querySelector('.reglages-choisis');
  const bouton = ecran.querySelector('.bouton-reglages');
  ecran.querySelector('.onglet-options').hidden = !vue.estHote;
  texte.hidden = !vue.reglages || vue.estHote;
  bouton.hidden = !vue.reglages || !vue.estHote;
  ecran.querySelector('.sans-option').hidden = Boolean(vue.reglages) || !vue.estHote;
  if (bouton.hidden || !vue.formatValide) panneauReglages.hidden = true;
  if (!vue.reglages) return;
  const resume = `${vue.reglages.titre} : ${vue.reglages.resume}`;
  texte.textContent = resume;
  ecran.querySelector('.resume-reglages').textContent = resume;
  if (!vue.estHote) return;
  document.getElementById('titre-reglages').textContent = vue.reglages.titre;
  for (const section of panneauReglages.querySelectorAll('[data-reglages]')) {
    section.hidden = section.dataset.reglages !== vue.mode;
  }
  reglagesRecus = vue.reglages;
  modesJoueur[vue.mode].remplirReglages?.(vue.reglages);
  remplirOptionsCommunes(vue.reglages.options);
}

// Les derniers réglages reçus : un appui n'en change qu'une partie, le serveur reçoit le tout.
let reglagesRecus = null;

function envoyerReglages(changement) {
  socket.emit('hote:reglerMode', { ...reglagesRecus.valeurs, ...changement });
}

// Longueur de la partie et temps pour répondre, pour les modes qui les proposent
// (le Défi des enchères n'a que la longueur).
function remplirOptionsCommunes(options) {
  const section = document.getElementById('options-communes');
  section.hidden = !options.longueurs;
  if (section.hidden) return;
  const { longueur, temps } = reglagesRecus.valeurs;
  document.getElementById('choix-longueur').replaceChildren(...options.longueurs.map(
    (choix) => boutonReglage(choix.libelle, choix.id === longueur, () => envoyerReglages({ longueur: choix.id })),
  ));
  const sansTemps = !options.temps;
  const titreTemps = document.getElementById('titre-choix-temps');
  titreTemps.hidden = sansTemps;
  titreTemps.textContent = options.titreTemps ?? 'Temps pour répondre';
  document.getElementById('choix-temps').hidden = sansTemps;
  if (sansTemps) return;
  document.getElementById('choix-temps').replaceChildren(...options.temps.map(
    (choix) => boutonReglage(choix.libelle, choix.id === temps, () => envoyerReglages({ temps: choix.id })),
  ));
}

// Un bouton de réglage. envoyer : ce que l'appui envoie au serveur, ou null s'il ne change rien.
function boutonReglage(texte, choisi, envoyer) {
  const bouton = document.createElement('button');
  bouton.className = 'bouton-mode';
  bouton.classList.toggle('choisi', choisi);
  bouton.textContent = texte;
  bouton.addEventListener('click', () => envoyer && envoyer());
  return bouton;
}

// L'hôte règle le format à la première étape, puis le voit en rappel comme les autres.
// « Jeu unique » n'est jamais marqué : c'est la valeur de départ du serveur, pas un choix, et un
// appui dessus passe tout de suite à l'étape suivante.
function afficherFormat(vue) {
  formatRecu = vue.format;
  const { type, jeux, duree } = vue.format;
  document.getElementById('format-choisi').textContent = type === 'petite'
    ? 'Jeu unique'
    : `Aventure — ${jeux} jeux, durée ${duree}`;
  document.querySelector('.choix-type[data-format="aventure"]').classList.toggle('choisi', type === 'aventure');
  for (const bouton of document.querySelectorAll('[data-duree]')) {
    bouton.classList.toggle('choisi', bouton.dataset.duree === duree);
  }
  document.getElementById('reglage-aventure').hidden = type !== 'aventure';
  document.getElementById('jeux').textContent = jeux;
  document.getElementById('jeux-moins').disabled = jeux <= JEUX_MIN;
  document.getElementById('jeux-plus').disabled = jeux >= JEUX_MAX;
}

// Salle d'attente et tableau : l'hôte choisit le mode, les autres voient le mode choisi.
function afficherModes(nomEcran, vue) {
  const ecran = document.querySelector(`main[data-ecran="${nomEcran}"]`);
  const texte = ecran.querySelector('.mode-choisi');
  texte.textContent = `Mode : ${vue.modeChoisi}`;
  texte.hidden = vue.estHote;
  const liste = ecran.querySelector('.choix-modes');
  liste.hidden = !vue.estHote;
  afficherFiltres(ecran, vue);
  if (!vue.estHote) return;
  liste.replaceChildren(...vue.modes
    .filter((mode) => !humeurFiltree || mode.fiche?.humeur === humeurFiltree)
    .map((mode) => boutonMode(mode, vue.mode)));
}

// Jeu unique : la liste des jeux est ouverte. Aventure : repliée sous un titre.
function afficherChoixManuel(nomEcran, visible, vue) {
  const bloc = document.querySelector(`main[data-ecran="${nomEcran}"] .jeu-a-la-main`);
  bloc.hidden = !visible;
  // Seulement au changement de format : sinon chaque mise à jour refermerait ce que l'hôte a ouvert.
  if (bloc.dataset.format === vue.format.type) return;
  bloc.dataset.format = vue.format.type;
  const aventure = vue.format.type === 'aventure';
  bloc.querySelector('summary').hidden = !aventure;
  bloc.open = !aventure;
}

// Les jeux par humeur : « Tous », puis une par famille. Mémorisé tant que la page est ouverte.
let humeurFiltree = null;

function afficherFiltres(ecran, vue) {
  const barre = ecran.querySelector('.filtres-modes');
  barre.hidden = !vue.estHote;
  if (barre.hidden) return;
  const humeurs = [...new Set(vue.modes.map((mode) => mode.fiche?.humeur).filter(Boolean))];
  barre.replaceChildren(...[null, ...humeurs].map((humeur) => {
    const bouton = boutonReglage(humeur ?? 'Tous', humeur === humeurFiltree, () => {
      humeurFiltree = humeur;
      afficherModes(ecran.dataset.ecran, vue);
    });
    bouton.classList.add('filtre');
    return bouton;
  }));
}

// La vignette d'un jeu : son image, son nom, sa durée et le nombre de joueurs qu'il faut.
function boutonMode(mode, modeChoisi) {
  const bouton = document.createElement('button');
  bouton.className = 'bouton-mode';
  bouton.classList.toggle('choisi', mode.id === modeChoisi);
  bouton.dataset.mode = mode.id;
  bouton.disabled = !mode.disponible;
  const detail = document.createElement('small');
  if (mode.fiche) {
    const image = document.createElement('span');
    image.className = 'image-jeu';
    image.textContent = mode.fiche.emoji;
    bouton.append(image);
    detail.textContent = `${mode.fiche.minutes} min · dès ${mode.joueursMin}`;
  }
  if (mode.bientot) detail.textContent = 'Bientôt';
  else if (!mode.disponible) detail.textContent = `${mode.joueursMin} joueurs min.`;
  bouton.append(mode.nom, detail);
  return bouton;
}

// Les boutons sont recréés à chaque mise à jour : un seul écouteur pour tous.
document.addEventListener('click', (evenement) => {
  const bouton = evenement.target.closest('.bouton-mode[data-mode]');
  if (bouton && !bouton.disabled) socket.emit('hote:choisirMode', bouton.dataset.mode);
});

// Un joueur à désigner (Qui de nous ?, vote d'Undercover) : sa pastille et son pseudo.
function boutonCandidat(candidat) {
  const bouton = document.createElement('button');
  bouton.className = 'bouton-candidat';
  bouton.classList.toggle('deconnecte', !candidat.connecte);
  bouton.dataset.id = candidat.id;
  const rond = document.createElement('span');
  rond.className = 'pastille';
  rond.style.setProperty('--couleur', `var(--joueur-${candidat.couleur})`);
  const pseudo = document.createElement('span');
  pseudo.className = 'pseudo-candidat';
  pseudo.textContent = candidat.pseudo;
  bouton.append(rond, pseudo);
  return bouton;
}

const MEDAILLES = { or: '🥇 Médaille d\'or', argent: '🥈 Médaille d\'argent', bronze: '🥉 Médaille de bronze' };

function afficherFin(vue) {
  document.getElementById('rang-fin').textContent = texteRang(vue.rang);
  document.getElementById('score-fin').textContent = textePoints(vue.score);
  let gain = 'Zéro point. Tu as participé, c\'est déjà ça.';
  if (vue.gain > 0) gain = vue.medaille ? `${MEDAILLES[vue.medaille]}, +${vue.gain} points` : `+${vue.gain} points`;
  document.getElementById('medaille-fin').textContent = gain;
  document.getElementById('bouton-suivant-fin').hidden = !vue.estHote;
}

function afficherTableau(vue) {
  document.getElementById('rang-tableau').textContent = texteRang(vue.rangGlobal);
  document.getElementById('points-tableau').textContent = textePoints(vue.pointsGlobaux);
  const boutonRejouer = document.getElementById('bouton-rejouer');
  boutonRejouer.textContent = vue.format.type === 'aventure' ? 'Partie suivante' : 'Rejouer';
  boutonRejouer.hidden = !vue.estHote;
  boutonRejouer.disabled = !vue.assezDeJoueurs;
  afficherChangerFormat('tableau', vue);
  afficherModes('tableau', vue);
  afficherChoixManuel('tableau', vue.estHote, vue);
  afficherReglages(vue);
}

function afficherGrandGagnant(vue) {
  document.getElementById('titre-grand-gagnant').textContent = vue.estGrandGagnant
    ? '🏆 Tu gagnes l\'aventure. Garde ta modestie.'
    : `🏆 ${vue.grandGagnant} gagne l'aventure. Tu applaudis.`;
  document.getElementById('rang-grand-gagnant').textContent = texteRang(vue.rangGlobal);
  document.getElementById('points-grand-gagnant').textContent = textePoints(vue.pointsGlobaux);
  const boutonNouvelle = document.getElementById('bouton-nouvelle-aventure');
  boutonNouvelle.hidden = !vue.estHote;
  boutonNouvelle.disabled = !vue.assezDeJoueurs;
  afficherChangerFormat('grandGagnant', vue);
}

function afficherChangerFormat(nomEcran, vue) {
  document.querySelector(`main[data-ecran="${nomEcran}"] .bouton-changer-format`).hidden = !vue.estHote;
}

function textePoints(points) {
  return points > 1 ? `${points} points` : `${points} point`;
}

function texteRang(rang) {
  return rang === 1 ? '1er' : `${rang}e`;
}
