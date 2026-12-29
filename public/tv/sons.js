// Sons et musique de la TV, synthétisés par le navigateur (docs/sons.md).
// Aucun fichier audio : chaque son est une petite suite de notes jouées par des oscillateurs.
// Sans Web Audio, tout reste silencieux et le jeu marche normalement.

const contexteAudio = window.AudioContext ? new AudioContext() : null;

const VOLUME_SONS = 0.3;
const VOLUME_MUSIQUE = 0.35;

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
  // La suite infernale : une note par couleur.
  touche(t, { couleur = 0 } = {}) {
    note(midi([60, 64, 67, 72][couleur]), t, 0.34, { forme: 'triangle' });
    note(midi([72, 76, 79, 84][couleur]), t, 0.2, { forme: 'sine', volume: 0.35 });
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

// De vrais morceaux (Kevin MacLeod, voir musiques/CREDITS.txt), un par ambiance, lus au fil de
// l'eau : rien n'est chargé d'avance. « force » : le niveau du morceau, qui rattrape les écarts
// d'enregistrement ; pendant un jeu, la musique reste derrière. « retard » : secondes d'attente.
const MORCEAUX = {
  attente: { force: 1 },
  reflexion: { force: 0.75 },
  vitesse: { force: 0.3 },
  mystere: { force: 0.34 },
  reverie: { force: 0.24 },
  // Après le roulement et la fanfare.
  podium: { force: 0.47, retard: 4 },
};

// Pas de musique là où il faut écouter la TV ou les autres.
const JEUX_SANS_MUSIQUE = ['blind-test', 'chapeau', 'mot-interdit', 'suite-infernale'];
const FAMILLES = {
  vitesse: ['rafale', 'plus-ou-moins', 'vrai-faux', 'wiki-course', 'meme-reponse', 'sondage', 'defi-encheres', 'petit-bac'],
  mystere: ['undercover', 'bluff', 'menteur', 'deux-verites', 'village-endormi'],
  reverie: ['dessin', 'telephone-dessine', 'legende', 'qui-de-nous'],
};

// Le morceau que demande l'état reçu, ou null.
function musiqueDe(salle) {
  if (salle.etat === 'lobby' || salle.etat === 'tableau') return 'attente';
  if (salle.etat === 'podium' || salle.etat === 'grandGagnant') return 'podium';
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

// Entre deux morceaux, rien ne remonte le volume : ni Barnabé qui se tait, ni un réglage.
const volumeMusique = () => (morceauJoue && !musiqueEnFondu ? VOLUME_MUSIQUE * MORCEAUX[morceauJoue].force * facteurMusique * (musiqueBaissee ? 0.3 : 1) : 0);

function ajusterMusique(dureeS = 0.3) {
  if (!contexteAudio) return;
  const t = contexteAudio.currentTime;
  sortieMusique.gain.cancelScheduledValues(t);
  sortieMusique.gain.setValueAtTime(sortieMusique.gain.value, t);
  sortieMusique.gain.linearRampToValueAtTime(volumeMusique(), t + dureeS);
}

let morceauDemande = null;
let morceauJoue = null;
let musiqueEnFondu = false;
let minuteurMusique = null;
const DUREE_FONDU_S = 0.6;
// nom → lecteur <audio>, créé à la première écoute. Il garde sa place : d'une partie à l'autre,
// on n'entend pas toujours le même début.
const lecteurs = {};

function lecteurDe(nom) {
  if (!lecteurs[nom]) {
    lecteurs[nom] = new Audio(`/tv/musiques/${nom}.mp3`);
    lecteurs[nom].loop = true;
    contexteAudio.createMediaElementSource(lecteurs[nom]).connect(sortieMusique);
  }
  return lecteurs[nom];
}

// Appelée à chaque état reçu, avec le nom d'un morceau ou null (fondu puis silence).
// Si le son est bloqué, la musique démarre au déblocage.
function jouerMusique(nom) {
  morceauDemande = nom;
  if (!sonDebloque() || morceauJoue === nom) return;
  const enCours = Object.values(lecteurs).some((lecteur) => !lecteur.paused);
  morceauJoue = nom;
  musiqueEnFondu = true;
  ajusterMusique(DUREE_FONDU_S);
  clearTimeout(minuteurMusique);
  const attenteS = Math.max(enCours ? DUREE_FONDU_S : 0, MORCEAUX[nom]?.retard ?? 0);
  minuteurMusique = setTimeout(changerMorceau, attenteS * 1000);
}

// Le fondu est fini : l'ancien morceau s'arrête, le nouveau monte.
function changerMorceau() {
  for (const lecteur of Object.values(lecteurs)) lecteur.pause();
  musiqueEnFondu = false;
  if (!morceauJoue) return;
  // Fichier absent ou réseau coupé : le jeu continue sans musique.
  lecteurDe(morceauJoue).play().catch(() => {});
  ajusterMusique(DUREE_FONDU_S);
}

// ---------- Déblocage ----------

// Les navigateurs bloquent le son tant qu'on n'a pas interagi avec la page :
// le bandeau reste affiché jusqu'au premier appui, quel qu'il soit. La page ne peut pas passer
// outre ; seul le réglage « Son : Autoriser » du navigateur l'évite (docs/sons.md).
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
  for (const geste of ['click', 'pointerdown', 'pointerup', 'touchend', 'keydown', 'keyup']) document.addEventListener(geste, debloquer, true);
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
