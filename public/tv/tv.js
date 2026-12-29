const socket = io();

// La page est conçue en 1920×1080 : on la réduit ou l'agrandit en bloc pour tenir
// entière dans la fenêtre, centrée et sans déformation.
function ajusterEchelle() {
  const echelle = Math.min(window.innerWidth / 1920, window.innerHeight / 1080);
  const decalageX = (window.innerWidth - 1920 * echelle) / 2;
  const decalageY = (window.innerHeight - 1080 * echelle) / 2;
  document.getElementById('scene').style.transform =
    `translate(${decalageX}px, ${decalageY}px) scale(${echelle})`;
}

ajusterEchelle();
window.addEventListener('resize', ajusterEchelle);

// sessionStorage : un rechargement ou une coupure retrouve la salle,
// un nouvel onglet (ou l'app relancée) en crée une nouvelle. Au chargement, on attend
// les scripts des modes : l'état reçu en réponse a besoin de leurs écrans.
socket.on('connect', () => {
  document.getElementById('bandeau-connexion').hidden = true;
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', reprendreSalle, { once: true });
  else reprendreSalle();
});

function reprendreSalle() {
  socket.emit('tv:creer', {
    code: sessionStorage.getItem('codeSalle'),
    jetonTv: sessionStorage.getItem('jetonTv'),
  });
}

// Avant le premier état, l'écran « Connexion au serveur… » est déjà affiché.
// Ensuite, le bandeau signale la coupure par-dessus l'écran figé.
socket.on('disconnect', () => {
  document.getElementById('bandeau-connexion').hidden = premierEtatRecu;
});

// Wake Lock : l'écran de la TV reste allumé si le navigateur le permet (HTTPS seulement).
// Le navigateur le relâche quand la page passe en arrière-plan : on le redemande au retour.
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

document.addEventListener('visibilitychange', garderEcranAllume);

// Écrans de chaque mode pendant une partie, par phase. Remplis par /tv/modes/<mode>.js.
const modesTv = {};

let intervalleChrono = null;

// Un texte trop large pour son cadre rétrécit jusqu'à y tenir, sans passer sous les 40 px lisibles
// à 3 mètres (docs/spec.md).
function reduireTexte(element) {
  element.style.fontSize = '';
  let taille = parseFloat(getComputedStyle(element).fontSize);
  while (element.scrollWidth > element.clientWidth && taille > 40) {
    taille = Math.max(40, taille - 4);
    element.style.fontSize = `${taille}px`;
  }
}

// Les textes coupés d'une liste passent sur plusieurs lignes, sauf si l'écran n'a plus la place :
// ils restent alors coupés avec « … ».
function deplierTextes(liste, cadre) {
  liste.classList.remove('deplie');
  const hauteurMax = Math.max(cadre.scrollHeight, cadre.clientHeight);
  liste.classList.add('deplie');
  if (cadre.scrollHeight > hauteurMax) liste.classList.remove('deplie');
}

// Étape affichée (« partie:question:3 »…). Tant qu'elle ne change pas, on ne reconstruit
// pas la question et les réponses, pour ne pas rejouer leurs animations d'arrivée.
let etapeAffichee = '';

// Aucun son au premier état reçu après le chargement : un rechargement ne rejoue rien.
// Ensuite, un seul son par état reçu : le premier demandé (le lancement passe avant
// le « ding » de la première question).
let premierEtatRecu = true;
let sonDejaJoue = false;
// Pause de l'hôte : l'écran du jeu reste figé sous « Pause », rien ne joue.
let pauseEnCours = false;

function sonner(nom, options) {
  if (premierEtatRecu || sonDejaJoue) return;
  sonDejaJoue = true;
  jouerSon(nom, options);
}

socket.on('salle:etat', afficherEtat);

function afficherEtat(salle) {
  sessionStorage.setItem('codeSalle', salle.code);
  sessionStorage.setItem('jetonTv', salle.jetonTv);
  habillerAnimaux(salle.tenues);
  reglerVolumes(salle.ambiance);
  const { phase = '', numero = '' } = salle.etat === 'annonce'
    ? { phase: salle.annonceVue.etape, numero: salle.annonceVue.numero }
    : salle.etatMode;
  const etape = `${salle.etat}:${phase}:${numero}`;
  const nouvelleEtape = etape !== etapeAffichee;
  const etatPrecedent = etapeAffichee.split(':')[0];
  etapeAffichee = etape;
  clearInterval(intervalleChrono);
  cancelAnimationFrame(compteurScores);
  afficherQrCoin(salle);
  jouerSonsCommuns(salle, etatPrecedent, nouvelleEtape);
  afficherPause(salle);
  if (salle.etat === 'partie') {
    // En pause, l'écran n'est redessiné qu'après un rechargement de la TV.
    if (!pauseEnCours || nouvelleEtape) {
      afficherEcran(`${salle.mode}-${phase}`);
      modesTv[salle.mode][phase](salle, nouvelleEtape);
    }
    if (pauseEnCours) figerPartie(salle);
  } else if (salle.etat === 'podium') {
    afficherEcran('podium');
    afficherPodium(salle);
  } else if (salle.etat === 'tableau') {
    afficherEcran('tableau');
    afficherTableau(salle);
  } else if (salle.etat === 'grandGagnant') {
    afficherEcran('grandGagnant');
    afficherCeremonie(salle);
  } else if (salle.etat === 'annonce') {
    afficherAnnonce(salle);
  } else {
    afficherEcran('lobby');
    afficherLobby(salle);
    animerLobby(salle);
  }
  resserrerListes();
  if (nouvelleEtape) {
    lancerCompteursDeScore();
    animerDepassements(document.querySelector('main:not([hidden])'), document.getElementById('scene').getBoundingClientRect().width / 1920);
    if (salle.etat !== 'podium' && salle.etat !== 'grandGagnant') rangerConfettis();
  }
  commenterPartie(salle, nouvelleEtape);
  annoncerDerniereManche(salle, nouvelleEtape);
  premierEtatRecu = false;
  garderEcranAllume();
}

// Une soirée à 8 ou 10 : une liste qui dépasserait le bas de l'écran est réduite d'autant
// (jusqu'à 70 %), plutôt que coupée.
const LISTES_A_RESSERRER = '.classement-colonne, .wc-lignes, .wc-parcours, .a-resserrer';

function resserrerListes() {
  const ecran = document.querySelector('main:not([hidden])');
  const cadre = document.getElementById('scene').getBoundingClientRect();
  const echelle = cadre.width / 1920;
  for (const liste of ecran.querySelectorAll(LISTES_A_RESSERRER)) {
    liste.style.zoom = '';
    liste.style.justifyContent = '';
    if (!liste.lastElementChild) continue;
    const mesurer = () => {
      const haut = (liste.firstElementChild.getBoundingClientRect().top - cadre.top) / echelle;
      const bas = (liste.lastElementChild.getBoundingClientRect().bottom - cadre.top) / echelle;
      return { haut, bas };
    };
    let { haut, bas } = mesurer();
    // Une liste centrée déborde aussi par le haut : on la mesure calée en haut.
    if (bas > 1064 && getComputedStyle(liste).justifyContent === 'center') {
      liste.style.justifyContent = 'flex-start';
      ({ haut, bas } = mesurer());
    }
    if (bas > 1064) liste.style.zoom = Math.max(0.7, (1064 - haut) / (bas - haut));
  }
}

// Les animations (barres de temps…) s'arrêtent sous l'écran « Pause » et reprennent ensuite
// là où elles en étaient : le serveur a décalé ses chronos d'autant.
function afficherPause(salle) {
  pauseEnCours = salle.etat === 'partie' && Boolean(salle.pause);
  document.getElementById('pause').hidden = !pauseEnCours;
  document.getElementById('scene').classList.toggle('en-pause', pauseEnCours);
}

// Le chrono affiché s'arrête (et son tic-tac), le mode coupe ses extraits ou ses vidéos.
function figerPartie(salle) {
  clearInterval(intervalleChrono);
  modesTv[salle.mode].mettreEnPause?.();
}

function jouerSonsCommuns(salle, etatPrecedent, nouvelleEtape) {
  sonDejaJoue = false;
  jouerMusique(musiqueDe(salle));
  if (!nouvelleEtape) return;
  if (salle.etat === 'partie' && etatPrecedent !== 'partie') sonner('lancement');
  // Au podium, l'accord final tombe à l'arrivée du 1er, 2,5 s après l'écran (tv.css).
  if (salle.etat === 'podium' && !premierEtatRecu) {
    jouerSon('roulement', { duree: 1.4 });
    sonner('podium', { dans: 1.5 });
    lancerConfettis(2.6);
  }
}

// Petit QR code dans un coin pendant la partie, pour les retardataires.
function afficherQrCoin(salle) {
  document.getElementById('qr-coin').hidden = salle.etat === 'lobby';
  document.getElementById('code-coin').textContent = salle.code;
  afficherQr(document.getElementById('qr-coin-image'), salle.code);
}

function afficherQr(image, code) {
  const srcQr = `/qr/${code}.svg`;
  if (image.getAttribute('src') !== srcQr) image.src = srcQr;
}

function afficherEcran(nom) {
  for (const ecran of document.querySelectorAll('main')) {
    ecran.hidden = ecran.dataset.ecran !== nom;
  }
}

function afficherLobby(salle) {
  document.getElementById('code').textContent = salle.code;
  // URL courte : sans le protocole ni le code (affiché en grand juste dessous).
  // Si elle est trop longue, elle passe à la ligne avant « /joueur ».
  const url = salle.urlJoueur.replace(/^https?:\/\//, '').replace(/\?.*$/, '');
  const coupure = url.lastIndexOf('/');
  document.getElementById('url').replaceChildren(
    url.slice(0, coupure), document.createElement('wbr'), url.slice(coupure),
  );
  afficherQr(document.getElementById('qr'), salle.code);
  const arrivees = remplirEtiquettes(
    document.getElementById('liste-joueurs'),
    salle.joueurs.map((joueur) => etiquetteJoueur(joueur, joueur.id === salle.hoteId)),
  );
  if (arrivees > 0) sonner('arrivee');
  afficherModeChoisi(salle.modeChoisi);
  document.getElementById('format-tv').textContent = texteFormat(salle.format);
  document.getElementById('format-tv').hidden = false;
  const reglages = document.getElementById('reglages-tv');
  reglages.hidden = !salle.reglages;
  if (salle.reglages) reglages.textContent = `${salle.reglages.titre} : ${salle.reglages.resume}`;
  // Première étape de l'hôte : ni le format ni le mode ne sont encore choisis.
  if (!salle.formatValide) {
    document.getElementById('nom-mode').textContent = 'L\'hôte choisit le format. Laissons-le réfléchir.';
    for (const id of ['regle-mode', 'minimum-mode', 'reglages-tv', 'format-tv']) document.getElementById(id).hidden = true;
  }
}

function texteFormat(format) {
  if (format.type === 'petite') return 'Jeu unique';
  return `Aventure — ${format.jeux} jeux, durée ${format.duree}`;
}

function afficherModeChoisi(mode) {
  document.getElementById('nom-mode').textContent = mode.nom;
  document.getElementById('regle-mode').textContent = mode.regleCourte;
  document.getElementById('regle-mode').hidden = false;
  const minimum = document.getElementById('minimum-mode');
  minimum.textContent = `${mode.joueursMin} joueurs minimum. Le compte n'y est pas.`;
  minimum.hidden = mode.assezDeJoueurs;
}

function etiquetteJoueur(joueur, estHote) {
  const element = document.createElement('li');
  element.dataset.id = joueur.id;
  element.append(pastille(joueur.couleur), texte('pseudo', joueur.pseudo));
  if (estHote) element.append(forme('couronne'));
  griserSiDeconnecte(element, joueur);
  return element;
}

// Seules les étiquettes qui n'étaient pas encore affichées arrivent en rebond.
// Renvoie leur nombre, pour jouer un son à l'arrivée d'un joueur ou d'une réponse.
function remplirEtiquettes(liste, etiquettes) {
  const dejaAffiches = [...liste.children].map((element) => element.dataset.id);
  const nouvelles = etiquettes.filter((etiquette) => !dejaAffiches.includes(etiquette.dataset.id));
  for (const etiquette of nouvelles) etiquette.classList.add('nouveau');
  liste.replaceChildren(...etiquettes);
  return nouvelles.length;
}

function griserSiDeconnecte(element, joueur) {
  if (!joueur.connecte) element.classList.add('deconnecte');
}

function pastille(couleur) {
  const element = document.createElement('span');
  element.className = 'pastille';
  element.style.setProperty('--couleur', `var(--joueur-${couleur})`);
  return element;
}

// Pastille sans pseudo à côté : l'initiale la distingue, y compris pour un joueur daltonien.
// Array.from ne coupe pas un émoji en deux.
function pastilleInitiale(joueur) {
  const element = pastille(joueur.couleur);
  element.classList.add('initiale');
  element.style.setProperty('--couleur-initiale', `var(--texte-joueur-${joueur.couleur})`);
  element.textContent = Array.from(joueur.pseudo)[0].toLocaleUpperCase('fr');
  return element;
}

// Pastilles à initiale, pour une liste d'étiquettes : au-delà de max, les premières puis « +N ».
function pastillesSeules(joueurs, max = Infinity) {
  const visibles = joueurs.length > max ? joueurs.slice(0, max - 1) : joueurs;
  const elements = visibles.map((joueur) => {
    const element = document.createElement('li');
    element.className = 'seule';
    element.append(pastilleInitiale(joueur));
    griserSiDeconnecte(element, joueur);
    return element;
  });
  if (visibles.length < joueurs.length) {
    const reste = document.createElement('li');
    reste.className = 'seule reste';
    reste.textContent = `+${joueurs.length - visibles.length}`;
    elements.push(reste);
  }
  return elements;
}

function forme(classes) {
  const element = document.createElement('span');
  element.className = `forme ${classes}`;
  return element;
}

// La barre se vide en même temps que le temps restant mesuré par le serveur.
function viderBarreTemps(barre, tempsRestantMs) {
  barre.style.animation = 'none';
  void barre.offsetWidth;
  barre.style.animation = `vider ${tempsRestantMs}ms linear forwards`;
}

// Seconde affichée par le chrono : chaque état reçu relance lancerChrono,
// et une même seconde ne doit pas faire deux fois tic-tac.
let secondeAffichee = null;

// Simple affichage : c'est le serveur qui décide de la fin de la manche.
// Le tic-tac suit l'affichage, même après un rechargement.
function lancerChrono(element, tempsRestantMs) {
  const fin = Date.now() + tempsRestantMs;
  const afficher = () => {
    const secondes = Math.max(0, Math.ceil((fin - Date.now()) / 1000));
    if (secondes !== secondeAffichee && secondes >= 1 && secondes <= 5) {
      jouerSon('tictac', { dernier: secondes === 1 });
    }
    secondeAffichee = secondes;
    // Chrono de plusieurs minutes (Wiki course) : « 4:59 ».
    element.textContent = element.classList.contains('chrono-minutes')
      ? `${Math.floor(secondes / 60)}:${String(secondes % 60).padStart(2, '0')}`
      : secondes;
    element.classList.toggle('urgent', secondes <= 5);
  };
  afficher();
  intervalleChrono = setInterval(afficher, 250);
}

// Partie commune des écrans où l'on attend les réponses : son de la nouvelle étape, barre de
// temps, chrono, et pastilles de ceux qui ont répondu. Le texte propre au mode est affiché avant.
// ids : { barre, chrono, pastilles }, les identifiants des éléments de l'écran.
function afficherAttenteReponses(salle, nouvelleEtape, ids, ontRepondu) {
  const { tempsRestantMs } = salle.etatMode;
  const pastilles = document.getElementById(ids.pastilles);
  if (nouvelleEtape) {
    sonner('etape');
    viderBarreTemps(document.getElementById(ids.barre), tempsRestantMs);
    pastilles.replaceChildren();
  }
  lancerChrono(document.getElementById(ids.chrono), tempsRestantMs);

  const joueursAyantRepondu = salle.joueurs.filter((joueur) => ontRepondu.includes(joueur.id));
  const nouvelles = remplirEtiquettes(
    pastilles,
    joueursAyantRepondu.map((joueur) => etiquetteJoueur(joueur, false)),
  );
  if (nouvelles > 0) sonner('reponse');
}

// Une phrase parmi plusieurs, choisie d'après l'étape : la même pendant tout l'écran
// (chaque état reçu redessine), une autre à l'étape suivante.
function phraseDuMoment(phrases, etape) {
  let somme = 0;
  for (const lettre of etape) somme += lettre.charCodeAt(0);
  return phrases[somme % phrases.length];
}

const PHRASES_CLASSEMENT = [
  'Voici le classement. Certains devraient s\'asseoir. Points globaux ensuite.',
  'Le classement. J\'ai vu pire. Rarement. Points globaux ensuite.',
  'Les résultats. Je n\'ai rien truqué, hélas. Points globaux ensuite.',
];

const EMOJI_MEDAILLE = { or: '🥇', argent: '🥈', bronze: '🥉' };

// Tous les joueurs de rang 3 ou mieux : les ex æquo partagent la même marche.
// Un joueur à 0 point peut être sur une marche sans médaille.
function afficherPodium(salle) {
  const { classement } = salle.etatMode;
  for (const rang of [1, 2, 3]) {
    const noms = classement.filter((ligne) => ligne.rang === rang).map((ligne) => {
      const element = document.createElement('li');
      const tete = pastille(ligne.couleur);
      if (ligne.score > 0) tete.classList.add('ravi');
      element.append(tete, texte('pseudo', ligne.pseudo));
      const medaille = salle.medaillesPartie[ligne.id];
      if (medaille) element.append(texte('medaille', EMOJI_MEDAILLE[medaille]));
      griserSiDeconnecte(element, ligne);
      return element;
    });
    const liste = document.getElementById(`podium-${rang}`);
    liste.replaceChildren(...noms);
    liste.parentElement.classList.toggle('vide', noms.length === 0);
    // Trois ex æquo ou plus : les têtes rapetissent pour tenir sur la marche.
    liste.classList.toggle('nombreux', noms.length > 2);
  }
  document.getElementById('classement-podium').replaceChildren(
    ...classement.map((ligne) => {
      const element = ligneClassement(ligne, false);
      const gain = salle.gainsPartie?.[ligne.id];
      if (gain) element.append(texte('gain', `${EMOJI_MEDAILLE[salle.medaillesPartie[ligne.id]] ?? ''} +${gain}`.trim()));
      return element;
    }),
  );
  // Le numéro de partie fait varier la phrase d'un podium à l'autre.
  document.querySelector('main[data-ecran="podium"] .attente').textContent =
    phraseDuMoment(PHRASES_CLASSEMENT, `${etapeAffichee}:${salle.numeroPartie}`);
  // Un mode peut ajouter une ligne au podium commun (« Le plus désigné »…) ou ses prix.
  document.getElementById('plus-designe').hidden = true;
  document.getElementById('prix-podium').hidden = true;
  faireParler('barnabe-podium', salle, 'podium', `${salle.code}:${salle.numeroPartie}`);
  document.querySelector('main[data-ecran="podium"] .attente').hidden = salle.animateur === 'bavard';
  const { completerPodium } = modesTv[salle.mode];
  if (completerPodium) completerPodium(salle);
  // Écran plein (10 joueurs et une ligne du mode) : Barnabé laisse la place.
  const bulle = document.getElementById('barnabe-podium');
  if (bulle.offsetTop + bulle.offsetHeight > 1080) bulle.hidden = true;
}

function afficherTableau(salle) {
  const { format, numeroPartie } = salle;
  let sousTitre = `Après le jeu ${numeroPartie}`;
  if (format.type === 'aventure') {
    sousTitre = numeroPartie <= format.jeux ? `Jeu ${numeroPartie} sur ${format.jeux} terminé` : `Jeu ${numeroPartie}, en plus`;
  }
  document.getElementById('sous-titre-tableau').textContent = sousTitre;
  document.getElementById('departage').hidden = !salle.departage;
  document.getElementById('prochain-mode').textContent = salle.modeChoisi.nom;
  completerTableau(salle);
}

// Avec le gain de la manche : flèche de changement de rang, et score qui monte
// depuis celui d'avant la manche (lancerCompteursDeScore).
function ligneClassement(ligne, avecGain) {
  const element = document.createElement('li');
  if (avecGain && ligne.rangAvant) element.dataset.rangAvant = ligne.rangAvant;
  const rang = texte('rang', `${ligne.rang}.`);
  const pseudo = texte('pseudo', ligne.pseudo);
  const score = texte('score', ligne.score);
  if (!avecGain) {
    element.append(rang, pastille(ligne.couleur), pseudo, score);
    griserSiDeconnecte(element, ligne);
    return element;
  }
  score.dataset.depart = ligne.score - ligne.points;
  score.dataset.arrivee = ligne.score;
  const gain = texte('gain', ligne.points > 0 ? `+${ligne.points}` : '✗');
  if (ligne.points === 0) gain.classList.add('zero');
  const tete = pastille(ligne.couleur);
  tete.classList.add(ligne.points > 0 ? 'ravi' : 'depite');
  element.append(rang, flecheRang(ligne), tete, pseudo, score, gain);
  griserSiDeconnecte(element, ligne);
  return element;
}

// ▲ si le joueur a gagné des places, ▼ s'il en a perdu. Rien avant le premier classement.
function flecheRang(ligne) {
  const fleche = texte('fleche', '');
  if (ligne.rangAvant === null || ligne.rangAvant === ligne.rang) return fleche;
  const monte = ligne.rang < ligne.rangAvant;
  fleche.textContent = monte ? '▲' : '▼';
  fleche.classList.add(monte ? 'monte' : 'descend');
  return fleche;
}

const DUREE_COMPTEUR_MS = 1000;
let compteurScores = null;

// À une nouvelle étape, les scores du classement affiché montent jusqu'à leur valeur,
// une fois le classement apparu (son animation-delay dans tv.css).
function lancerCompteursDeScore() {
  const ecran = document.querySelector('main:not([hidden])');
  const scores = [...ecran.querySelectorAll('.classement .score[data-depart], .pupitres .score[data-depart]')];
  if (scores.length === 0) return;
  const delai = parseFloat(getComputedStyle(scores[0].closest('.classement, .pupitres')).animationDelay) || 0;
  const debut = performance.now() + delai * 1000;
  const afficher = (maintenant) => {
    const avancement = Math.min(1, Math.max(0, (maintenant - debut) / DUREE_COMPTEUR_MS));
    // Rapide au début, puis ralentit en arrivant.
    const progression = 1 - (1 - avancement) ** 3;
    for (const score of scores) {
      const depart = Number(score.dataset.depart);
      score.textContent = Math.round(depart + (Number(score.dataset.arrivee) - depart) * progression);
    }
    if (avancement < 1) compteurScores = requestAnimationFrame(afficher);
  };
  compteurScores = requestAnimationFrame(afficher);
}

function texte(classe, contenu) {
  const element = document.createElement('span');
  element.className = classe;
  element.textContent = contenu;
  return element;
}
