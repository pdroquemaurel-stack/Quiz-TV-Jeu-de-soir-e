import { ambianceParDefaut } from './ambiance.js';
import { randomBytes } from 'node:crypto';
import { classementGlobal, passerAuPodium, trouverGrandGagnant } from './medailles.js';
import { journaliser, journaliserErreur } from './journal.js';
import { modes } from './modes/index.js';
import { DUREES, appliquerDuree } from './durees.js';
import { joueursPresents } from './presents.js';

export const JOUEURS_MAX = 10;
export const DELAI_ABSENCE_MS = 10000;
export const DELAI_FERMETURE_MS = 30 * 60 * 1000;
export const DUREE_PODIUM_MS = 20000;
export const JEUX_MIN = 2;
export const JEUX_MAX = 15;
export const SCORE_MAX = 999999;
const DUREE_EXPLICATION_MS = 30000;
const PSEUDO_MAX = 12;
const LETTRES = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';

// Numéros de couleur : la teinte réelle est dans public/commun/theme.css (--joueur-N).
export const COULEURS_JOUEURS = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10];

const ERREURS = {
  salle_introuvable: 'Salle introuvable. Vérifie le code.',
  pseudo_pris: 'Pseudo déjà pris. Sois original.',
  salle_pleine: `Salle pleine (${JOUEURS_MAX} max). Il fallait venir plus tôt.`,
  exclu: 'L\'hôte t\'a retiré de la salle. Tu peux revenir, si on te pardonne.',
  pseudo_invalide: `Pseudo de 1 à ${PSEUDO_MAX} caractères. Pas un roman.`,
};

export const salles = {};

// Hors de la salle, pour ne pas partir dans salle:etat.
// Clés : « CODE:etape », « CODE:absence:idJoueur », « CODE:fermeture ».
const minuteurs = new Map();

function programmer(cle, delaiMs, action) {
  annuler(cle);
  const minuteur = setTimeout(() => {
    minuteurs.delete(cle);
    // Une erreur imprévue ne perd que cette action, pas toutes les salles du serveur.
    try {
      action();
    } catch (erreur) {
      journaliserErreur(`minuteur ${cle}`, erreur);
    }
  }, delaiMs);
  minuteurs.set(cle, minuteur);
}

function annuler(cle) {
  clearTimeout(minuteurs.get(cle));
  minuteurs.delete(cle);
}

const cleAbsence = (salle, id) => `${salle.code}:absence:${id}`;

export function erreur(code) {
  return { code, message: ERREURS[code] };
}

function genererCode() {
  let code;
  do {
    code = '';
    for (let i = 0; i < 4; i++) {
      code += LETTRES[Math.floor(Math.random() * LETTRES.length)];
    }
  } while (salles[code]);
  return code;
}

export function creerSalle(tvSocketId) {
  const salle = {
    code: genererCode(),
    mode: 'quiz',
    etat: 'lobby',
    hoteId: null,
    tvSocketId,
    jetonTv: 't_' + randomBytes(16).toString('hex'),
    joueurs: [],
    // Id et clé des joueurs exclus : leur ancien téléphone ne revient pas tout seul.
    exclusions: [],
    questionsVues: [],
    derniereActiviteA: Date.now(),
    // « petite » : un jeu unique. « aventure » : un nombre de jeux, d'une durée choisie.
    format: { type: 'petite', jeux: 5, duree: 'moyenne' },
    aventureEnCours: false,
    // Salle d'attente en deux étapes : l'hôte valide d'abord le format, puis choisit le mode.
    formatValide: false,
    numeroPartie: 0,
    grandGagnantId: null,
    debutPodiumA: null,
    medaillesPartie: {},
    // Pause de l'hôte pendant une partie : { depuisA }, ou null.
    pause: null,
    // Réglages de chaque mode (thèmes du quiz…), rangés par id de mode et jamais lus ici.
    reglagesMode: {},
    etatMode: {},
    // La grande expédition (docs/aventure.md).
    animateur: 'bavard',
    ambiance: ambianceParDefaut(),
    annonce: null,
    roue: { exclus: [], joues: [], refusUtilise: false },
    modesExpliques: [],
  };
  salles[salle.code] = salle;
  journaliser(salle.code, 'salle créée');
  return salle;
}

export function trouverSalle(code) {
  return salles[String(code ?? '').trim().toUpperCase()] ?? null;
}

function joueursConnectes(salle) {
  return salle.joueurs.filter((joueur) => joueur.connecte);
}

export function modeDe(salle) {
  return modes[salle.mode];
}

// MODE_DEV=1 : jouer seul à tous les modes, pour essayer sur le PC. Jamais sur Render, où cette
// variable oubliée laisserait passer n'importe quel jeu en pleine soirée.
export const modeDev = () => process.env.MODE_DEV === '1' && !process.env.RENDER;

// Le minimum dépend du mode.
export function modeDisponible(salle, mode) {
  const minimum = modeDev() ? 1 : mode.joueursMin;
  return joueursConnectes(salle).length >= minimum;
}

export function assezDeJoueurs(salle) {
  return modeDisponible(salle, modeDe(salle));
}

// Choix de l'hôte, en salle d'attente ou au tableau. Renvoie true si le mode a changé.
// Un mode à venir n'est pas dans le registre : il est refusé comme un mode inconnu.
export function choisirMode(salle, id) {
  if (salle.etat !== 'lobby' && salle.etat !== 'tableau') return false;
  if (!Object.hasOwn(modes, id) || !modeDisponible(salle, modes[id])) return false;
  salle.mode = id;
  return true;
}

// Format choisi par l'hôte en salle d'attente. Renvoie true s'il est accepté.
export function configurerFormat(salle, format) {
  const { type, jeux = salle.format.jeux, duree = salle.format.duree } = format ?? {};
  if (salle.etat !== 'lobby' || (type !== 'petite' && type !== 'aventure')) return false;
  if (!Number.isInteger(jeux) || jeux < JEUX_MIN || jeux > JEUX_MAX || !DUREES.includes(duree)) return false;
  salle.format = { type, jeux, duree };
  return true;
}

// « Démarrer » de l'hôte : on passe au choix du mode. Renvoie true si c'est accepté.
export function validerFormat(salle) {
  if (salle.etat !== 'lobby' || salle.formatValide) return false;
  salle.formatValide = true;
  for (const joueur of salle.joueurs) if (joueur.id === salle.hoteId || joueur.animalChoisi) joueur.animalFige = true;
  const aventure = salle.format.type === 'aventure';
  // Une nouvelle aventure part de zéro ; en changer les réglages en cours de route garde les points.
  if (aventure && !salle.aventureEnCours) nouvelleAventure(salle);
  salle.aventureEnCours = aventure;
  if (aventure) appliquerDuree(salle);
  return true;
}

// Le format est validé et il y a assez de joueurs pour le mode choisi.
export function peutLancer(salle) {
  return salle.etat === 'lobby' && salle.formatValide && assezDeJoueurs(salle);
}

// Réglages du mode choisis par l'hôte en salle d'attente ou au tableau, comme le mode
// (thèmes du quiz, longueur de la partie…). Le mode les valide. Renvoie true s'ils sont acceptés.
export function reglerMode(salle, donnees) {
  const mode = modeDe(salle);
  // Après la roue, l'hôte peut encore changer les options pendant l'explication.
  const enExplication = salle.etat === 'annonce' && salle.annonce.etape === 'explication';
  if ((salle.etat !== 'lobby' && salle.etat !== 'tableau' && !enExplication) || !mode.validerReglages) return false;
  // La salle : un réglage peut dépendre du nombre de joueurs (Le village endormi).
  const reglages = mode.validerReglages(donnees, salle);
  if (!reglages) return false;
  salle.reglagesMode[salle.mode] = reglages;
  return true;
}

// Lancer ou rejouer : le mode tire son contenu et démarre la première manche.
export function demarrerPartie(salle) {
  salle.etat = 'partie';
  salle.numeroPartie++;
  for (const joueur of salle.joueurs) joueur.animalFige = true;
  salle.medaillesPartie = {};
  salle.pause = null;
  salle.annonce = null;
  if (!salle.modesExpliques.includes(salle.mode)) salle.modesExpliques.push(salle.mode);
  if (!salle.roue.joues.includes(salle.mode)) salle.roue.joues.push(salle.mode);
  modeDe(salle).demarrerPartie(salle);
}

// Fin d'une étape de l'annonce (docs/aventure.md) : de la roue à l'explication, puis au jeu.
// S'il n'y a plus assez de joueurs, on revient d'où l'on venait.
export function avancerAnnonce(salle) {
  const { annonce } = salle;
  // Après la roue, toujours : tout le monde voit les options avant de jouer.
  if (annonce.etape === 'roue' && (annonce.explication || annonce.parRoue)) {
    annonce.etape = 'explication';
    annonce.finA = Date.now() + DUREE_EXPLICATION_MS;
    return;
  }
  if (assezDeJoueurs(salle)) return demarrerPartie(salle);
  salle.etat = annonce.retour;
  salle.annonce = null;
}

// Arrêt par l'hôte. Les points ne sont ajoutés qu'à la révélation : une manche
// en cours n'est donc pas comptée. Les médailles se font sur les scores du moment.
// Renvoie true si la partie a été terminée.
export function terminerPartie(salle) {
  if (salle.etat !== 'partie') return false;
  salle.pause = null;
  passerAuPodium(salle);
  return true;
}

// Pause de l'hôte, à tout moment de la partie : plus aucun chrono ne tourne
// (voir synchroniserMinuteur). Renvoie true si c'est accepté.
export function mettreEnPause(salle) {
  if (salle.etat !== 'partie' || salle.pause) return false;
  salle.pause = { depuisA: Date.now() };
  journaliser(salle.code, 'pause');
  return true;
}

// Correction d'un score par l'hôte, depuis le menu pause : { joueurId, score }, un entier
// de 0 à SCORE_MAX. Les points globaux suivent au podium, par les médailles.
// Renvoie true si c'est accepté.
export function modifierScore(salle, donnees) {
  const { joueurId, score } = donnees ?? {};
  if (salle.etat !== 'partie' || !salle.pause) return false;
  if (!Number.isInteger(score) || score < 0 || score > SCORE_MAX) return false;
  const joueur = joueursPresents(salle).find((j) => j.id === joueurId);
  if (!joueur) return false;
  journaliser(salle.code, `score ${joueur.pseudo} corrigé : ${joueur.score} → ${score}`);
  joueur.score = score;
  return true;
}

// Reprise : le mode décale ses heures de la durée de la pause, et chaque chrono repart avec
// le temps qui lui restait. Une déconnexion pendant la pause est vérifiée maintenant.
export function reprendrePartie(salle) {
  if (salle.etat !== 'partie' || !salle.pause) return false;
  const dureeMs = Date.now() - salle.pause.depuisA;
  const exclus = salle.pause.exclus ?? [];
  salle.pause = null;
  modeDe(salle).decalerHeures(salle, dureeMs);
  for (const id of exclus) sortirDuJeu(salle, id);
  if (salle.etat === 'partie') modeDe(salle).verifierFinAnticipee(salle);
  journaliser(salle.code, `reprise après ${Math.round(dureeMs / 1000)} s de pause`);
  return true;
}

// Après le podium : le grand gagnant d'une aventure, sinon le tableau des points globaux.
export function passerApresPodium(salle) {
  if (salle.etat !== 'podium') return false;
  const gagnant = salle.format.type === 'aventure'
    ? trouverGrandGagnant(salle.joueurs, salle.numeroPartie, salle.format.jeux)
    : null;
  salle.grandGagnantId = gagnant;
  salle.etat = gagnant ? 'grandGagnant' : 'tableau';
  return true;
}

// Après un grand gagnant : tout repart de zéro, avec les mêmes réglages.
export function nouvelleAventure(salle) {
  salle.numeroPartie = 0;
  salle.grandGagnantId = null;
  salle.roue.refusUtilise = false;
  for (const joueur of salle.joueurs) {
    delete joueur.stats;
    delete joueur.pointsAvant;
    joueur.pointsGlobaux = 0;
    joueur.medailles = { or: 0, argent: 0, bronze: 0 };
  }
}

// « Partie suivante », « Rejouer » ou « Nouvelle aventure ».
export function peutRejouer(salle) {
  return (salle.etat === 'tableau' || salle.etat === 'grandGagnant') && assezDeJoueurs(salle);
}

// Retour au choix du format, depuis le choix du mode, le tableau ou le grand gagnant.
// Les points globaux restent, sauf après un grand gagnant.
export function changerFormat(salle) {
  const depuisLeMode = salle.etat === 'lobby' && salle.formatValide;
  if (!depuisLeMode && salle.etat !== 'tableau' && salle.etat !== 'grandGagnant') return false;
  if (salle.etat === 'grandGagnant') nouvelleAventure(salle);
  salle.etat = 'lobby';
  salle.formatValide = false;
  return true;
}

// Plus de couleur libre (11e joueur pendant qu'un autre est déconnecté) :
// on reprend celle d'un joueur exclu, sinon celle d'un joueur déconnecté.
function couleurPourNouveauJoueur(salle) {
  const prises = salle.joueurs.map((joueur) => joueur.couleur);
  const libre = COULEURS_JOUEURS.find((couleur) => !prises.includes(couleur));
  const absent = salle.joueurs.find((joueur) => joueur.exclu) ?? salle.joueurs.find((joueur) => !joueur.connecte);
  return libre ?? absent.couleur;
}

// L'animal est figé quand l'hôte valide le format. Un joueur qui n'a pas encore choisi (arrivé
// après, ou pris de court) garde un seul choix, jusqu'au premier jeu.
export function peutChoisirAnimal(salle, joueur) {
  return salle.etat === 'lobby' && !joueur.animalFige;
}

// Un animal par couleur : le joueur prend un animal libre.
export function choisirAnimal(salle, joueur, numero) {
  if (!peutChoisirAnimal(salle, joueur) || !COULEURS_JOUEURS.includes(numero)) return false;
  if (salle.joueurs.some((autre) => autre !== joueur && autre.couleur === numero)) return false;
  joueur.couleur = numero;
  joueur.animalChoisi = true;
  joueur.animalFige = salle.formatValide;
  return true;
}

// « Finir la soirée » au tableau : la cérémonie, avec le premier au classement global.
export function ouvrirCeremonie(salle) {
  if (salle.etat !== 'tableau') return false;
  const premier = [...salle.joueurs].sort((a, b) => b.pointsGlobaux - a.pointsGlobaux)[0];
  if (!premier || premier.pointsGlobaux === 0) return false;
  salle.grandGagnantId = premier.id;
  salle.etat = 'grandGagnant';
  return true;
}

// Renvoie { joueur } ou { erreur }.
export function ajouterJoueur(salle, pseudoSaisi, socketId) {
  const pseudo = String(pseudoSaisi ?? '').trim();
  if (pseudo.length < 1 || pseudo.length > PSEUDO_MAX) {
    return { erreur: erreur('pseudo_invalide') };
  }
  const pseudoPris = joueursPresents(salle).some(
    (joueur) => joueur.pseudo.toLowerCase() === pseudo.toLowerCase(),
  );
  if (pseudoPris) return { erreur: erreur('pseudo_pris') };

  if (joueursConnectes(salle).length >= JOUEURS_MAX) return { erreur: erreur('salle_pleine') };

  const joueur = {
    id: 'j_' + randomBytes(4).toString('hex'),
    // Secret remis à ce seul téléphone : l'id est public (listes de candidats), la clé non.
    cle: 'c_' + randomBytes(16).toString('hex'),
    pseudo,
    couleur: couleurPourNouveauJoueur(salle),
    score: 0,
    pointsGlobaux: 0,
    medailles: { or: 0, argent: 0, bronze: 0 },
    connecte: true,
    socketId,
    arriveeA: Date.now(),
  };
  salle.joueurs.push(joueur);
  journaliser(salle.code, `+joueur ${pseudo} (${joueursConnectes(salle).length} connectés)`);
  verifierHote(salle);
  surveillerFermeture(salle);
  return { joueur };
}

// Renvoie le joueur, ou null si cet id n'est pas (ou plus) dans la salle,
// ou si la clé secrète n'est pas la sienne.
export function reconnecterJoueur(salle, id, cle, socketId) {
  const joueur = salle.joueurs.find((j) => j.id === id);
  if (!joueur) return null;
  if (!cle || joueur.cle !== cle) {
    journaliser(salle.code, `reconnexion refusée pour ${joueur.id} (clé invalide)`);
    return null;
  }
  joueur.connecte = true;
  joueur.socketId = socketId;
  journaliser(salle.code, `retour ${joueur.pseudo} (${joueursConnectes(salle).length} connectés)`);
  annuler(cleAbsence(salle, id));
  verifierHote(salle);
  surveillerFermeture(salle);
  return joueur;
}

// Des points globaux ou une médaille : le joueur a déjà joué dans cette salle.
function aUnHistorique(joueur) {
  const { or, argent, bronze } = joueur.medailles;
  return joueur.pointsGlobaux > 0 || or + argent + bronze > 0;
}

// Au bout de 10 s d'absence : retrait en salle d'attente d'un joueur sans historique,
// sinon il reste (grisé) et perd seulement le rôle d'hôte.
export function deconnecterJoueur(salle, joueur, quandChange) {
  joueur.connecte = false;
  joueur.socketId = null;
  journaliser(salle.code, `déconnexion ${joueur.pseudo} (${joueursConnectes(salle).length} connectés)`);
  programmer(cleAbsence(salle, joueur.id), DELAI_ABSENCE_MS, () => {
    if (salle.etat === 'lobby' && !aUnHistorique(joueur)) retirerJoueur(salle, joueur.id);
    else if (salle.hoteId === joueur.id) transfererHote(salle);
    quandChange(salle);
  });
  surveillerFermeture(salle);
}

export function retirerJoueur(salle, id) {
  annuler(cleAbsence(salle, id));
  const retire = salle.joueurs.find((joueur) => joueur.id === id);
  if (retire) journaliser(salle.code, `-joueur ${retire.pseudo} retiré`);
  salle.joueurs = salle.joueurs.filter((joueur) => joueur.id !== id);
  if (salle.hoteId === id) {
    salle.hoteId = null;
    transfererHote(salle);
  }
}

// L'ancien téléphone d'un joueur exclu, qui revient avec son id et sa clé.
export function estExclu(salle, id, cle) {
  return salle.exclusions.some((exclu) => exclu.id === id && exclu.cle === cle);
}

// Il manquerait des joueurs au jeu en cours : l'exclusion le terminerait. Le téléphone de
// l'hôte l'annonce dans sa confirmation.
export function exclusionTermine(salle) {
  const minimum = modeDev() ? 1 : modeDe(salle).joueursMin;
  return salle.etat === 'partie' && joueursPresents(salle).length - 1 < minimum;
}

// L'hôte exclut un joueur (docs/exclure-un-joueur.md). Hors d'une partie, il quitte la salle.
// Pendant une partie, il est marqué « exclu » et ne sera vraiment retiré qu'au podium.
// Renvoie le socket de son téléphone à prévenir ({ socketId }, null s'il est déconnecté), ou null.
export function exclureJoueur(salle, joueurId) {
  const joueur = joueursPresents(salle).find((j) => j.id === joueurId);
  if (!joueur || joueur.id === salle.hoteId) return null;
  const { socketId } = joueur;
  const terminer = exclusionTermine(salle);
  salle.exclusions.push({ id: joueur.id, cle: joueur.cle });
  journaliser(salle.code, `${joueur.pseudo} exclu par l'hôte`);
  if (salle.etat === 'partie') {
    annuler(cleAbsence(salle, joueur.id));
    Object.assign(joueur, { exclu: true, connecte: false, socketId: null, score: 0 });
    if (terminer) terminerPartie(salle);
    else if (salle.pause) salle.pause.exclus = [...(salle.pause.exclus ?? []), joueur.id];
    else sortirDuJeu(salle, joueur.id);
  } else {
    retirerJoueur(salle, joueur.id);
  }
  if (salle.etat === 'annonce') salle.annonce.prets = salle.annonce.prets.filter((id) => id !== joueur.id);
  // La cérémonie continue avec le premier de ceux qui restent.
  if (salle.grandGagnantId === joueur.id) salle.grandGagnantId = classementGlobal(salle.joueurs)[0].id;
  surveillerFermeture(salle);
  return { socketId };
}

// Le mode passe la main d'un joueur clé (orateur, enchérisseur…), puis la manche se termine
// s'il était le dernier attendu.
function sortirDuJeu(salle, joueurId) {
  if (salle.etat !== 'partie') return;
  modeDe(salle).exclure?.(salle, joueurId);
  if (salle.etat === 'partie') modeDe(salle).verifierFinAnticipee(salle);
}

// Le rôle passe au joueur connecté arrivé le plus tôt. S'il n'y en a aucun, rien ne change.
export function transfererHote(salle) {
  const successeur = joueursConnectes(salle)
    .filter((joueur) => joueur.id !== salle.hoteId)
    .sort((a, b) => a.arriveeA - b.arriveeA)[0];
  if (!successeur) return;
  salle.hoteId = successeur.id;
  journaliser(salle.code, `hôte → ${successeur.pseudo}`);
}

// À chaque arrivée : on désigne un hôte s'il n'y en a pas, ou si l'hôte est absent
// depuis plus de 10 s (son minuteur d'absence est alors écoulé).
function verifierHote(salle) {
  const hote = salle.joueurs.find((joueur) => joueur.id === salle.hoteId);
  const absentTropLongtemps = hote && !hote.connecte && !minuteurs.has(cleAbsence(salle, hote.id));
  if (!hote || absentTropLongtemps) transfererHote(salle);
}

// Renvoie la salle si le jeton est le bon, sinon null.
export function reconnecterTv(code, jetonTv, socketId) {
  const salle = trouverSalle(code);
  if (!salle || !jetonTv || salle.jetonTv !== jetonTv) return null;
  salle.tvSocketId = socketId;
  journaliser(salle.code, 'TV reconnectée');
  surveillerFermeture(salle);
  return salle;
}

// La salle dont ce socket est la TV, ou null.
export function trouverSalleParTv(socketId) {
  return Object.values(salles).find((salle) => salle.tvSocketId === socketId) ?? null;
}

export function deconnecterTv(socketId) {
  const salle = trouverSalleParTv(socketId);
  if (!salle) return;
  salle.tvSocketId = null;
  journaliser(salle.code, 'TV déconnectée');
  surveillerFermeture(salle);
}

// Fermeture après 30 min sans aucune connexion, ni TV ni joueur.
function surveillerFermeture(salle) {
  salle.derniereActiviteA = Date.now();
  const cle = `${salle.code}:fermeture`;
  if (salle.tvSocketId || joueursConnectes(salle).length > 0) return annuler(cle);
  if (!minuteurs.has(cle)) programmer(cle, DELAI_FERMETURE_MS, () => fermerSalle(salle));
}

export function fermerSalle(salle) {
  for (const cle of [...minuteurs.keys()]) {
    if (cle.startsWith(`${salle.code}:`)) annuler(cle);
  }
  delete salles[salle.code];
  journaliser(salle.code, 'salle fermée');
}

// Pour /sante : des nombres seulement, rien de sensible.
export function statistiques() {
  const toutes = Object.values(salles);
  return {
    salles: toutes.length,
    joueursConnectes: toutes.reduce((total, salle) => total + joueursConnectes(salle).length, 0),
  };
}

export function trouverJoueurParSocket(socketId) {
  for (const salle of Object.values(salles)) {
    const joueur = salle.joueurs.find((j) => j.socketId === socketId);
    if (joueur) return { salle, joueur };
  }
  return null;
}

// Renvoie { salle, joueur } seulement si ce socket est celui de l'hôte.
export function trouverHoteParSocket(socketId) {
  const trouve = trouverJoueurParSocket(socketId);
  if (!trouve || trouve.salle.hoteId !== trouve.joueur.id) return null;
  return trouve;
}

// Programme le passage à l'étape suivante : celle du mode pendant la partie,
// le tableau à la fin du podium. L'échéance est une heure fixe : resynchroniser
// ne décale jamais le chrono. Pendant une pause, rien n'est programmé.
export function synchroniserMinuteur(salle, quandAvance) {
  const cle = `${salle.code}:etape`;
  annuler(cle);
  if (salle.pause) return;

  const auPodium = salle.etat === 'podium';
  const enAnnonce = salle.etat === 'annonce';
  let fin;
  if (auPodium) fin = salle.debutPodiumA + DUREE_PODIUM_MS;
  else if (enAnnonce) fin = salle.annonce.finA;
  else fin = modeDe(salle).echeance(salle);
  if (fin === null) return;

  programmer(cle, Math.max(0, fin - Date.now()), () => {
    if (auPodium) passerApresPodium(salle);
    else if (enAnnonce) avancerAnnonce(salle);
    else modeDe(salle).avancer(salle);
    quandAvance(salle);
  });
}
