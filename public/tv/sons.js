// Sons et musique de la TV, synthétisés par le navigateur (docs/sons.md).
// Aucun fichier audio : chaque son est une petite suite de notes jouées par des oscillateurs.
// Sans Web Audio, tout reste silencieux et le jeu marche normalement.

const contexteAudio = window.AudioContext ? new AudioContext() : null;

const VOLUME_SONS = 0.3;
const VOLUME_MUSIQUE = 0.1;

// Deux sorties : on règle et on coupe la musique sans toucher aux sons.
const sortieSons = contexteAudio && sortie(VOLUME_SONS);
const sortieMusique = contexteAudio && sortie(VOLUME_MUSIQUE);

function sortie(volume) {
  const gain = contexteAudio.createGain();
  gain.gain.value = volume;
  gain.connect(contexteAudio.destination);
  return gain;
}

function sonDebloque() {
  return contexteAudio !== null && contexteAudio.state === 'running';
}

// Hauteur d'une note à partir de son numéro MIDI (60 = do central, 69 = la 440 Hz).
function midi(numero) {
  return 440 * 2 ** ((numero - 69) / 12);
}

// Une note à l'heure `debut` de l'horloge audio. Le volume monte vite puis s'éteint,
// pour éviter les claquements. `glisseVers` fait glisser la hauteur jusqu'à la fin de la note.
function note(frequence, debut, duree, {
  forme = 'square', volume = 1, glisseVers = null, vers = sortieSons,
} = {}) {
  const oscillateur = contexteAudio.createOscillator();
  const enveloppe = contexteAudio.createGain();
  oscillateur.type = forme;
  oscillateur.frequency.setValueAtTime(frequence, debut);
  if (glisseVers) oscillateur.frequency.exponentialRampToValueAtTime(glisseVers, debut + duree);
  enveloppe.gain.setValueAtTime(0, debut);
  enveloppe.gain.linearRampToValueAtTime(volume, debut + 0.01);
  enveloppe.gain.exponentialRampToValueAtTime(0.001, debut + duree);
  oscillateur.connect(enveloppe);
  enveloppe.connect(vers);
  oscillateur.start(debut);
  oscillateur.stop(debut + duree + 0.05);
}

// Plusieurs notes à la suite : [numéro MIDI, décalage en s, durée en s].
function suite(t, notes, options) {
  for (const [numero, decalage, duree] of notes) note(midi(numero), t + decalage, duree, options);
}

// Les 12 sons. Chacun reçoit l'heure de départ `t` sur l'horloge audio.
const SONS = {
  arrivee(t) {
    note(midi(72), t, 0.15, { forme: 'sine', glisseVers: midi(86) });
  },
  lancement(t) {
    suite(t, [[60, 0, 0.15], [64, 0.15, 0.15], [67, 0.3, 0.15], [72, 0.45, 0.55]], { volume: 0.5 });
  },
  etape(t) {
    note(midi(84), t, 0.4, { forme: 'sine' });
    note(midi(96), t, 0.2, { forme: 'sine', volume: 0.3 });
  },
  reponse(t) {
    note(midi(96), t, 0.05, { forme: 'triangle', volume: 0.3 });
  },
  tictac(t, { dernier = false } = {}) {
    note(midi(dernier ? 88 : 81), t, 0.08, { volume: 0.4 });
  },
  revelation(t) {
    note(midi(67), t, 0.12, { volume: 0.4 });
    suite(t, [[72, 0.15, 0.65], [76, 0.15, 0.65], [79, 0.15, 0.65]], { volume: 0.25 });
  },
  victoire(t) {
    suite(t, [[72, 0, 0.12], [76, 0.1, 0.12], [79, 0.2, 0.12], [84, 0.3, 0.12], [88, 0.4, 0.6]],
      { forme: 'triangle' });
  },
  rate(t) {
    note(midi(67), t, 0.3, { forme: 'sawtooth', volume: 0.3, glisseVers: midi(66) });
    note(midi(65), t + 0.3, 0.7, { forme: 'sawtooth', volume: 0.3, glisseVers: midi(60) });
  },
  // Barnabé babille : quelques syllabes graves, jamais tout à fait les mêmes.
  blabla(t) {
    for (let i = 0; i < 6; i++) {
      note(midi(57 + Math.floor(Math.random() * 9)), t + i * 0.09, 0.07, { forme: 'triangle', volume: 0.35 });
    }
  },
  // La roue : des crans de plus en plus espacés pendant 3,6 s.
  roue(t) {
    for (let heure = 0, pas = 0.06; heure < 3.4; heure += pas, pas *= 1.07) {
      note(midi(91), t + heure, 0.03, { volume: 0.25 });
    }
  },
  // Roulement de tambour : des coups sourds de plus en plus forts.
  roulement(t, { duree = 1.6 } = {}) {
    for (let heure = 0; heure < duree; heure += 0.055) {
      note(midi(38 + (Math.round(heure / 0.055) % 2)), t + heure, 0.05, { forme: 'triangle', volume: 0.25 + (0.6 * heure) / duree });
    }
  },
  podium(t) {
    suite(t, [[67, 0, 0.1], [67, 0.13, 0.1], [67, 0.26, 0.1], [72, 0.4, 0.4], [67, 0.85, 0.15],
      [72, 1.05, 1.2], [76, 1.05, 1.2], [79, 1.05, 1.2]], { volume: 0.3 });
    suite(t, [[48, 0.4, 0.4], [43, 0.85, 0.15], [36, 1.05, 1.2]], { forme: 'triangle' });
  },
};

// Joue un son s'il est débloqué. `{ dans: 1.5 }` le décale de 1,5 s (podium).
// `tictac` a en plus `{ dernier: true }`, plus aigu.
function jouerSon(nom, options = {}) {
  if (!sonDebloque()) return;
  SONS[nom](contexteAudio.currentTime + (options.dans || 0), options);
}

// ---------- Musique ----------

// Une ambiance par famille de jeux. Chaque morceau : la durée d'une croche en secondes, une
// mélodie (une note MIDI par croche, null = silence) et une basse (une note par noire).
// « force » : le niveau par rapport à la salle d'attente. Pendant un jeu, elle reste derrière.
const octaves = (racines) => racines.flatMap((racine) => [racine, racine + 12, racine, racine + 12]);
const ___ = null;

const MORCEAUX = {
  // do, la, fa, sol : la salle d'attente.
  attente: {
    croche: 60 / 112 / 2,
    force: 1,
    formes: ['square', 'triangle'],
    melodie: [
      72, ___, 76, 79, 76, ___, 72, ___, 69, ___, 72, 76, 74, 72, 69, ___,
      65, 69, 72, ___, 74, 72, 69, ___, 67, ___, 71, 74, 79, ___, 74, ___,
      72, ___, 76, 79, 84, ___, 79, ___, 81, ___, 79, 76, 72, ___, 76, ___,
      77, 76, 74, 72, 69, 72, 74, ___, 71, ___, 74, ___, 79, ___, 74, ___,
    ],
    basse: octaves([48, 45, 41, 43, 48, 45, 41, 43]),
  },
  // Réflexion : peu de notes, un pas de chat.
  reflexion: {
    croche: 60 / 92 / 2,
    force: 0.55,
    formes: ['triangle', 'sine'],
    melodie: [
      69, ___, ___, 72, ___, ___, 71, ___, 69, ___, ___, 64, ___, ___, ___, ___,
      67, ___, ___, 71, ___, ___, 69, ___, 67, ___, ___, 62, ___, ___, ___, ___,
      65, ___, ___, 69, ___, ___, 67, ___, 65, ___, ___, 60, ___, ___, ___, ___,
      64, ___, 68, ___, 71, ___, 68, ___, 64, ___, ___, ___, ___, ___, ___, ___,
    ],
    basse: [45, 52, 45, 52, 45, 52, 45, 52, 43, 50, 43, 50, 43, 50, 43, 50,
      41, 48, 41, 48, 41, 48, 41, 48, 40, 47, 40, 47, 40, 47, 40, 47],
  },
  // Vitesse : ça court.
  vitesse: {
    croche: 60 / 148 / 2,
    force: 0.55,
    formes: ['square', 'triangle'],
    melodie: [
      74, ___, 74, 77, ___, 74, 81, ___, 79, ___, 77, 74, ___, 72, 74, ___,
      70, ___, 70, 74, ___, 70, 77, ___, 76, ___, 74, 72, ___, 69, 72, ___,
      74, ___, 74, 77, ___, 74, 81, ___, 82, ___, 81, 77, ___, 74, 77, ___,
      79, ___, 77, 76, ___, 72, 76, ___, 74, ___, ___, 74, ___, ___, 74, ___,
    ],
    basse: octaves([38, 38, 46, 45, 38, 38, 43, 45]),
  },
  // Mensonge : on marche sur la pointe des pieds.
  mystere: {
    croche: 60 / 100 / 2,
    force: 0.55,
    formes: ['triangle', 'triangle'],
    melodie: [
      ___, ___, 64, ___, 67, ___, 66, ___, ___, ___, 64, ___, 60, ___, ___, ___,
      ___, ___, 64, ___, 69, ___, 68, ___, ___, ___, 67, ___, 66, ___, ___, ___,
      ___, ___, 71, ___, 70, ___, 69, ___, ___, ___, 67, ___, 64, ___, ___, ___,
      ___, ___, 60, ___, 63, ___, 66, ___, 69, ___, 66, ___, 63, ___, ___, ___,
    ],
    basse: [40, ___, 47, ___, 40, ___, 46, ___, 40, ___, 47, ___, 40, ___, 46, ___,
      40, ___, 47, ___, 38, ___, 45, ___, 36, ___, 42, ___, 35, ___, 47, ___],
  },
  // Dessin et bêtises : une petite valse molle, à deux temps près.
  reverie: {
    croche: 60 / 104 / 2,
    force: 0.55,
    formes: ['sine', 'triangle'],
    melodie: [
      76, ___, 79, ___, 84, ___, 83, 79, 81, ___, 77, ___, 72, ___, ___, ___,
      74, ___, 77, ___, 81, ___, 79, 77, 79, ___, 76, ___, 72, ___, ___, ___,
      76, ___, 79, ___, 84, ___, 86, 84, 81, ___, 84, ___, 81, ___, 77, ___,
      74, 76, 77, ___, 71, ___, 74, ___, 72, ___, ___, ___, 67, ___, ___, ___,
    ],
    basse: octaves([48, 41, 50, 48, 48, 41, 43, 48]),
  },
};

// Pas de musique là où il faut écouter la TV ou les autres.
const JEUX_SANS_MUSIQUE = ['blind-test', 'chapeau', 'mot-interdit'];
const FAMILLES = {
  vitesse: ['rafale', 'vrai-faux', 'wiki-course', 'meme-reponse', 'sondage', 'defi-encheres', 'petit-bac'],
  mystere: ['undercover', 'bluff', 'menteur', 'deux-verites'],
  reverie: ['dessin', 'telephone-dessine', 'legende', 'qui-de-nous'],
};

// Le morceau que demande l'état reçu, ou null.
function musiqueDe(salle) {
  if (salle.etat === 'lobby' || salle.etat === 'tableau') return 'attente';
  if (salle.etat !== 'partie' || salle.pause || JEUX_SANS_MUSIQUE.includes(salle.mode)) return null;
  return Object.keys(FAMILLES).find((famille) => FAMILLES[famille].includes(salle.mode)) ?? 'reflexion';
}

// Volumes choisis par l'hôte (0 : coupé, 1 : doux, 2 : normal, 3 : fort).
const FACTEURS = [0, 0.4, 1, 1.8];
let facteurMusique = 1;
let musiqueBaissee = false;

function reglerVolumes({ musique = 2, sons = 2 } = {}) {
  if (!contexteAudio) return;
  sortieSons.gain.value = VOLUME_SONS * FACTEURS[sons];
  if (facteurMusique === FACTEURS[musique]) return;
  facteurMusique = FACTEURS[musique];
  ajusterMusique();
}

// Pendant que Barnabé parle, la musique se fait petite.
function baisserMusique(baissee) {
  musiqueBaissee = baissee;
  ajusterMusique();
}

const volumeMusique = () => (morceauJoue ? VOLUME_MUSIQUE * MORCEAUX[morceauJoue].force * facteurMusique * (musiqueBaissee ? 0.3 : 1) : 0);

function ajusterMusique(dureeS = 0.3) {
  if (!contexteAudio) return;
  const t = contexteAudio.currentTime;
  sortieMusique.gain.cancelScheduledValues(t);
  sortieMusique.gain.setValueAtTime(sortieMusique.gain.value, t);
  sortieMusique.gain.linearRampToValueAtTime(volumeMusique(), t + dureeS);
}

let morceauDemande = null;
let morceauJoue = null;
let intervalleMusique = null;
let prochainPas = 0;
let heureProchainPas = 0;

// Programme sur l'horloge audio les notes des 0,5 s à venir : la musique ne hoquette pas
// si la page est occupée un instant.
function programmerMusique() {
  const morceau = MORCEAUX[morceauJoue];
  // Après une longue mise en veille, on ne rattrape pas les notes manquées.
  if (heureProchainPas < contexteAudio.currentTime) heureProchainPas = contexteAudio.currentTime + 0.05;
  while (heureProchainPas < contexteAudio.currentTime + 0.5) {
    jouerPas(morceau, prochainPas, heureProchainPas);
    prochainPas = (prochainPas + 1) % morceau.melodie.length;
    heureProchainPas += morceau.croche;
  }
}

function jouerPas({ melodie, basse, croche, formes }, pas, heure) {
  if (melodie[pas]) note(midi(melodie[pas]), heure, croche * 0.9, { vers: sortieMusique, forme: formes[0], volume: formes[0] === 'square' ? 0.5 : 1 });
  if (pas % 2 === 0 && basse[pas / 2]) note(midi(basse[pas / 2]), heure, croche * 1.8, { vers: sortieMusique, forme: formes[1] });
}

// Appelée à chaque état reçu, avec le nom d'un morceau ou null (fondu puis silence).
// Si le son est bloqué, la musique démarre au déblocage.
function jouerMusique(nom) {
  morceauDemande = nom;
  if (!sonDebloque() || morceauJoue === nom) return;
  clearInterval(intervalleMusique);
  intervalleMusique = null;
  morceauJoue = nom;
  ajusterMusique(0.5);
  if (!nom) return;
  prochainPas = 0;
  heureProchainPas = contexteAudio.currentTime + 0.5;
  programmerMusique();
  intervalleMusique = setInterval(programmerMusique, 200);
}

// ---------- Déblocage ----------

// Les navigateurs bloquent le son tant qu'on n'a pas interagi avec la page :
// le bandeau reste affiché jusqu'au premier clic ou à la première touche.
function suivreDeblocage() {
  const bandeau = document.getElementById('bandeau-son');
  const mettreAJour = () => {
    bandeau.hidden = sonDebloque();
    if (sonDebloque()) jouerMusique(morceauDemande);
  };
  const debloquer = () => {
    if (!sonDebloque()) contexteAudio.resume();
  };
  contexteAudio.addEventListener('statechange', mettreAJour);
  document.addEventListener('click', debloquer);
  document.addEventListener('keydown', debloquer);
  mettreAJour();
}

if (contexteAudio) suivreDeblocage();

// ---------- Planche de sons (/tv?sons) ----------

// Le clic débloque le son s'il le faut, puis joue : le premier clic s'entend déjà.
function boutonPlanche(libelle, action) {
  const bouton = document.createElement('button');
  bouton.textContent = libelle;
  bouton.addEventListener('click', () => {
    if (contexteAudio) contexteAudio.resume().then(action);
  });
  return bouton;
}

function afficherPlanche() {
  const planche = document.createElement('div');
  planche.className = 'planche-sons';
  for (const nom of Object.keys(SONS)) {
    planche.append(boutonPlanche(nom, () => jouerSon(nom)));
    if (nom === 'tictac') {
      planche.append(boutonPlanche('tictac (1 s)', () => jouerSon('tictac', { dernier: true })));
    }
  }
  for (const nom of Object.keys(MORCEAUX)) {
    planche.append(boutonPlanche(`Musique : ${nom}`, () => jouerMusique(morceauJoue === nom ? null : nom)));
  }
  document.getElementById('scene').append(planche);
}

if (new URLSearchParams(location.search).has('sons')) afficherPlanche();
