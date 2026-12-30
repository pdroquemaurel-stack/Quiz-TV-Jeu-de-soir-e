// La grande expédition sur le téléphone (docs/aventure.md) : la manette (animal, score,
// consigne), le choix de l'animal, la roue et « Prêt ! ».
// Chargé après joueur.js : son écouteur de joueur:etat passe en second.

const element = (id) => document.getElementById(id);
let vueRecue = null;

affichagesCommuns.avant_jeu = afficherAnnonce;

socket.on('joueur:etat', (vue) => {
  vueRecue = vue;
  afficherManette(vue);
  if (vue.ecran === 'attente') afficherSalle(vue);
  if (vue.ecran === 'attente' || vue.ecran === 'tableau') afficherAccessoires(vue);
  if (vue.ecran === 'fin') afficherNouvelAccessoire(vue);
  if (vue.ambiance) afficherAmbiance(vue);
  if (vue.ecran === 'tableau') afficherApresPartie(vue);
  if (vue.ecran === 'grandGagnant') afficherTitre(vue);
  afficherConsigne();
});

socket.on('erreur', () => {
  element('consigne').hidden = true;
  element('reactions').hidden = true;
});

// ---------- La manette ----------

let scorePrecedent = null;

// En haut : son animal, qui réagit à son score, et ses points (partie, puis global).
function afficherManette(vue) {
  const global = vue.pointsGlobaux !== undefined;
  const score = global ? vue.pointsGlobaux : vue.score;
  element('mon-score').textContent = global ? `★ ${score}` : score;
  const tete = element('ma-pastille');
  if (!global) {
    if (scorePrecedent !== null && vue.score !== scorePrecedent) {
      tete.classList.toggle('ravi', vue.score > scorePrecedent);
      montrerGain(vue.score - scorePrecedent);
    }
    scorePrecedent = vue.score;
  } else {
    tete.classList.toggle('ravi', vue.ecran === 'grandGagnant' || (vue.ecran === 'fin' && vue.gain > 0));
    scorePrecedent = null;
  }
  tete.classList.toggle('depite', vue.ecran === 'fin' && vue.gain === 0);
}

// Une phrase qui dit quoi faire : d'après ce que l'écran affiché permet de toucher.
function afficherConsigne() {
  const consigne = element('consigne');
  const ecran = document.querySelector('main:not([hidden])');
  if (!vueRecue || !ecran || ecran.dataset.ecran === 'rejoindre') {
    consigne.hidden = true;
    element('reactions').hidden = true;
    return;
  }
  const aToi = [...ecran.querySelectorAll('button, input, canvas, .leaflet-container')]
    .some((controle) => !controle.disabled && controle.offsetParent !== null
      && !/suivant|coucou/i.test(controle.id) && !controle.closest('.outils-manette, .pour-voir'));
  consigne.textContent = aToi ? 'À toi de jouer' : 'Regarde la TV';
  consigne.classList.toggle('a-toi', aToi);
  consigne.hidden = false;
  // Les mains libres, on peut réagir : pendant un jeu, et devant les résultats.
  element('reactions').hidden = aToi || ['attente', 'avant_jeu'].includes(vueRecue.ecran) || vueRecue.pause;
}

// Les points gagnés jaillissent au milieu du téléphone, quel que soit le jeu.
function montrerGain(points) {
  if (points <= 0) return;
  const gain = element('gain-direct');
  gain.textContent = `+${points}`;
  gain.classList.remove('jaillit');
  void gain.offsetWidth;
  gain.classList.add('jaillit');
}

// ---------- Réactions ----------

for (const [numero, emoji] of REACTIONS.entries()) {
  const bouton = boutonManette('reaction', emoji, () => {
    socket.emit('joueur:reaction', numero);
    bouton.classList.remove('envoyee');
    void bouton.offsetWidth;
    bouton.classList.add('envoyee');
  });
  element('reactions').append(bouton);
}

// ---------- Accessoires ----------

function afficherAccessoires(vue) {
  const zone = document.querySelector(`main[data-ecran="${vue.ecran}"] .choix-accessoires`);
  zone.hidden = !vue.accessoires?.length;
  if (zone.hidden) return;
  zone.replaceChildren(...[null, ...vue.accessoires].map((id) => {
    const bouton = boutonManette('bouton-animal', '', () => socket.emit('joueur:accessoire', id));
    bouton.innerHTML = animalSvg(vue.couleur, 'neutre', id);
    bouton.setAttribute('aria-label', id ? nomAccessoire(id) : 'Sans accessoire');
    bouton.classList.toggle('choisi', id === vue.accessoire);
    return bouton;
  }));
}

function afficherNouvelAccessoire(vue) {
  const zone = element('nouvel-accessoire');
  zone.hidden = !vue.nouvelAccessoire;
  if (zone.hidden) return;
  const legende = document.createElement('span');
  legende.textContent = `Gagné : ${nomAccessoire(vue.nouvelAccessoire)}`;
  zone.innerHTML = animalSvg(vue.couleur, 'ravi', vue.nouvelAccessoire);
  zone.append(legende);
}

// ---------- Ambiance (hôte) ----------

const NIVEAUX = [[0, 'Coupé'], [1, 'Doux'], [2, 'Normal'], [3, 'Fort']];
const REGLAGES_AMBIANCE = [
  ['animateur', 'Barnabé', [['bavard', 'Bavard'], ['discret', 'Discret'], ['muet', 'Muet']]],
  ['voix', 'Sa voix (si la TV sait parler)', [[true, 'À voix haute'], [false, 'En silence']]],
  ['musique', 'Musique', NIVEAUX],
  ['sons', 'Sons', NIVEAUX],
];

// En salle d'attente, au tableau et dans le menu pause : les mêmes réglages.
function afficherAmbiance(vue) {
  const valeurs = { animateur: vue.animateur, ...vue.ambiance };
  for (const zone of document.querySelectorAll('.reglages-ambiance')) {
    zone.replaceChildren(...REGLAGES_AMBIANCE.flatMap(([nom, titre, choix]) => {
      const legende = document.createElement('p');
      legende.className = 'titre-onglet';
      legende.textContent = titre;
      const rangee = document.createElement('div');
      rangee.className = 'choix-ambiance';
      rangee.append(...choix.map(([valeur, libelle]) => {
        const bouton = boutonManette('bouton-mode', libelle, () => socket.emit('hote:ambiance', { [nom]: valeur }));
        bouton.classList.toggle('choisi', valeurs[nom] === valeur);
        return bouton;
      }));
      return [legende, rangee];
    }));
  }
}

// ---------- Salle d'attente ----------

function boutonManette(classe, contenu, action) {
  const bouton = document.createElement('button');
  bouton.className = classe;
  bouton.textContent = contenu;
  bouton.addEventListener('click', () => {
    vibrer(30);
    action();
  });
  return bouton;
}

// Le choix de l'animal disparaît une fois qu'il est figé (peutChoisirAnimal, server/salles.js).
function afficherAnimaux(vue) {
  element('animaux').hidden = !vue.peutChoisirAnimal;
  element('animaux').replaceChildren(...ANIMAUX.map(({ nom }, index) => {
    const numero = index + 1;
    const bouton = boutonManette('bouton-animal', '', () => socket.emit('joueur:animal', numero));
    bouton.innerHTML = animalSvg(numero, numero === vue.couleur ? 'ravi' : 'neutre');
    bouton.setAttribute('aria-label', nom);
    bouton.classList.toggle('choisi', numero === vue.couleur);
    bouton.disabled = vue.animauxPris.includes(numero);
    return bouton;
  }));
  element('mon-animal').textContent = `Tu es ${nomAnimal(vue.couleur)}. Touche-toi sur la photo pour saluer.`;
  element('coucou').innerHTML = animalSvg(vue.couleur, 'ravi');
}

function afficherSalle(vue) {
  afficherAnimaux(vue);
  const etapeMode = vue.estHote && vue.formatValide;
  element('outils-roue-attente').hidden = !etapeMode;
  if (etapeMode) afficherOutilsRoue('outils-roue-attente', vue);
}

// La roue et les jeux qu'elle peut tirer, pour l'hôte.
function afficherOutilsRoue(id, vue) {
  const zone = element(id);
  zone.querySelector('.tourner').disabled = !vue.modes.some((mode) => mode.disponible && !vue.exclus.includes(mode.id));
  zone.querySelector('.liste-roue').replaceChildren(...vue.modes.filter((mode) => !mode.bientot).map((mode) => {
    const actif = !vue.exclus.includes(mode.id);
    const bouton = boutonManette('bouton-mode', `${actif ? '✓' : (mode.fiche?.emoji ?? '')} ${mode.nom}`, () => socket.emit('hote:exclureMode', mode.id));
    bouton.classList.toggle('choisi', actif);
    bouton.setAttribute('aria-pressed', actif);
    return bouton;
  }));
}

// ---------- Explication et « Prêt ! » ----------

function afficherAnnonce(vue) {
  const { annonce } = vue;
  const roue = annonce.etape === 'roue';
  element('annonce-titre').textContent = roue ? 'La roue tourne…' : annonce.jeu.nom;
  element('annonce-texte').textContent = roue
    ? 'Croise les doigts.'
    : 'Les règles sont sur la TV.';
  const pret = element('bouton-pret');
  pret.hidden = roue;
  pret.disabled = vue.pret;
  pret.textContent = vue.pret ? 'Prêt ✓' : 'Prêt !';
  // Les options du jeu, une fois la roue arrêtée : l'hôte peut encore les changer.
  if (roue) {
    for (const zone of document.querySelectorAll('main[data-ecran="avant_jeu"] :is(.reglages-choisis, .onglet-options)')) zone.hidden = true;
    panneauReglages.hidden = true;
  } else afficherReglages(vue);
  element('bouton-passer').hidden = !vue.estHote;
  element('bouton-refuser').hidden = !vue.estHote || !annonce.peutRefuser;
}

// ---------- Tableau et cérémonie ----------

function afficherApresPartie(vue) {
  element('outils-roue-tableau').hidden = !vue.estHote;
  element('bouton-ceremonie').hidden = !vue.estHote || vue.format.type === 'aventure' || vue.pointsGlobaux === undefined;
  if (vue.estHote) afficherOutilsRoue('outils-roue-tableau', vue);
}

function afficherTitre(vue) {
  element('mon-titre').textContent = vue.titre.titre;
  element('raison-titre').textContent = vue.titre.raison;
}

// ---------- Appuis ----------

element('bouton-pret').addEventListener('click', (evenement) => {
  marquerEnvoi(evenement.target);
  socket.emit('joueur:pret');
});
element('bouton-passer').addEventListener('click', () => socket.emit('hote:suivant', { etape: etapeRecue }));
element('bouton-refuser').addEventListener('click', () => socket.emit('hote:relancerRoue'));
element('bouton-ceremonie').addEventListener('click', () => socket.emit('hote:ceremonie'));
element('coucou').addEventListener('click', () => {
  vibrer(30);
  socket.emit('joueur:coucou');
});

for (const bouton of document.querySelectorAll('.tourner')) {
  bouton.addEventListener('click', () => {
    vibrer(30);
    socket.emit('hote:roue');
  });
}
