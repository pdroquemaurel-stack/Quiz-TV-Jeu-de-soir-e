// Mode Deux vérités, un mensonge (docs/modes/jeux-rapides.md) : chacun écrit trois phrases sur
// lui-même, dont une fausse. Les autres cherchent le mensonge.
import {
  classement as classementCommun, cleReponse, creerOptions, echeanceDePhase, listerAttendus, melanger,
  participe, passerAuPodium, phaseEnCours, rangDe, tempsRestantMs, tousOntRepondu,
} from './commun.js';

export const id = 'deux-verites';
export const nom = 'Deux vérités, un mensonge';
export const regleCourte = 'Trois phrases sur toi, une fausse. Tes amis vont découvrir des choses. Ou pas.';
export const joueursMin = 3;
// Reprise après une pause de l'hôte : toutes les heures de etatMode avancent d'autant.
export { decalerHeures } from './commun.js';

export const DUREE_REVELATION_MS = 9000;
export const DUREE_ECRITURE_MS = 150000;
export const LONGUEUR_MAX = 80;
export const POINTS_TROUVE = 500;
export const POINTS_PIEGE = 250;

// Longueur : le nombre de séries écrites par chacun. Temps : pour voter.
const options = creerOptions(id, { longueurs: [1, 2], unite: ['série par joueur', 'séries par joueur'], temps: [20, 30, 45] });
export const { validerReglages, vueReglages } = options;
export const reglagesParDefaut = () => ({ longueur: 1, temps: 30 });
const reglagesDe = (salle) => salle.reglagesMode?.[id] ?? reglagesParDefaut();

export function demarrerPartie(salle) {
  for (const joueur of salle.joueurs) joueur.score = 0;
  const { longueur, temps } = reglagesDe(salle);
  salle.etatMode = { serie: 0, series: longueur, dureeVoteMs: temps * 1000, numero: 0 };
  ouvrirEcriture(salle);
}

function ouvrirEcriture(salle) {
  Object.assign(salle.etatMode, {
    phase: 'ecriture', debutPhaseA: Date.now(), serie: salle.etatMode.serie + 1, attendus: listerAttendus(salle), reponses: {}, passages: [], indexPassage: -1,
  });
}

// Les séries écrites passent une à une, phrases mélangées.
function cloreEcriture(salle) {
  const { etatMode } = salle;
  etatMode.passages = melanger(Object.keys(etatMode.reponses)).map((auteur) => {
    const { phrases, mensonge } = etatMode.reponses[auteur];
    const ordre = melanger([0, 1, 2]);
    return { auteur, phrases: ordre.map((i) => phrases[i]), mensonge: ordre.indexOf(mensonge) };
  });
  passageSuivant(salle);
}

function passageSuivant(salle) {
  const { etatMode } = salle;
  etatMode.indexPassage += 1;
  if (etatMode.indexPassage < etatMode.passages.length) {
    Object.assign(etatMode, { phase: 'vote', debutPhaseA: Date.now(), numero: etatMode.numero + 1, attendus: listerAttendus(salle), reponses: {} });
  } else if (etatMode.serie < etatMode.series) ouvrirEcriture(salle);
  else {
    // Plus de passage en cours : le podium ne doit plus en chercher les points.
    etatMode.phase = 'fin';
    passerAuPodium(salle);
  }
}

const passageEnCours = (salle) => salle.etatMode.passages[salle.etatMode.indexPassage];

function lirePhrases(contenu) {
  const { phrases, mensonge } = contenu;
  if (!Array.isArray(phrases) || phrases.length !== 3 || ![0, 1, 2].includes(mensonge)) return null;
  if (!phrases.every((phrase) => typeof phrase === 'string' && phrase.trim().length <= LONGUEUR_MAX && cleReponse(phrase) !== '')) return null;
  return { phrases: phrases.map((phrase) => phrase.trim()), mensonge };
}

// { phrases: [3 textes], mensonge: 0 à 2 } à l'écriture, { vote: 0 à 2 } ensuite.
export function enregistrerReponse(salle, joueurId, contenu) {
  const phase = phaseEnCours(salle);
  const { etatMode } = salle;
  if (typeof contenu !== 'object' || contenu === null || !participe(salle, joueurId) || etatMode.reponses[joueurId]) return false;
  if (phase === 'ecriture') {
    const lues = lirePhrases(contenu);
    if (!lues) return false;
    etatMode.reponses[joueurId] = lues;
    return true;
  }
  if (phase !== 'vote' || passageEnCours(salle).auteur === joueurId || ![0, 1, 2].includes(contenu.vote)) return false;
  etatMode.reponses[joueurId] = { vote: contenu.vote };
  return true;
}

export function verifierFinAnticipee(salle) {
  const phase = phaseEnCours(salle);
  const { etatMode } = salle;
  if (phase === 'ecriture' && tousOntRepondu(salle)) cloreEcriture(salle);
  else if (phase === 'vote') {
    const { auteur } = passageEnCours(salle);
    const votants = salle.joueurs.filter((joueur) => joueur.connecte && joueur.id !== auteur && etatMode.attendus.includes(joueur.id));
    if (votants.every((joueur) => etatMode.reponses[joueur.id])) reveler(salle);
  }
}

// L'hôte a exclu ce joueur : ses séries ne passent pas, celle à l'écran s'arrête sans points.
export function exclure(salle, joueurId) {
  const { etatMode } = salle;
  delete etatMode.reponses[joueurId];
  etatMode.passages = etatMode.passages.filter(({ auteur }, i) => i <= etatMode.indexPassage || auteur !== joueurId);
  if (etatMode.phase === 'vote' && passageEnCours(salle).auteur === joueurId) passageSuivant(salle);
}

function pointsGagnes(salle, joueurId) {
  const { phase, reponses } = salle.etatMode;
  if (phase !== 'revelation') return 0;
  const { auteur, mensonge } = passageEnCours(salle);
  if (joueurId === auteur) return POINTS_PIEGE * Object.values(reponses).filter(({ vote }) => vote !== mensonge).length;
  return reponses[joueurId]?.vote === mensonge ? POINTS_TROUVE : 0;
}

function reveler(salle) {
  Object.assign(salle.etatMode, { phase: 'revelation', debutPhaseA: Date.now() });
  for (const joueur of salle.joueurs) joueur.score += pointsGagnes(salle, joueur.id);
}

export function suivant(salle) {
  if (phaseEnCours(salle) !== 'revelation') return false;
  passageSuivant(salle);
  return true;
}

export function echeance(salle) {
  return echeanceDePhase(salle, { ecriture: DUREE_ECRITURE_MS, vote: salle.etatMode.dureeVoteMs, revelation: DUREE_REVELATION_MS });
}

export function avancer(salle) {
  const phase = phaseEnCours(salle);
  if (phase === 'ecriture') cloreEcriture(salle);
  else if (phase === 'vote') reveler(salle);
  else suivant(salle);
}

export function classement(salle) {
  return classementCommun(salle, pointsGagnes);
}

// ---------- Vues ----------

function vuePassage(salle) {
  const { auteur, phrases, mensonge } = passageEnCours(salle);
  const { phase, indexPassage, passages, numero } = salle.etatMode;
  return {
    numero, passage: indexPassage + 1, total: passages.length, auteurId: auteur, phrases,
    auteur: salle.joueurs.find((joueur) => joueur.id === auteur)?.pseudo ?? '?', ...(phase === 'revelation' && { mensonge }),
  };
}

export function vueTv(salle) {
  const phase = phaseEnCours(salle);
  if (salle.etat === 'podium') return { classement: classement(salle) };
  if (!phase) return {};
  const { reponses } = salle.etatMode;
  const vue = { phase, tempsRestantMs: tempsRestantMs(salle, echeance), ontRepondu: Object.keys(reponses) };
  if (phase === 'ecriture') return vue;
  Object.assign(vue, vuePassage(salle));
  if (phase === 'vote') return vue;
  const votants = [0, 1, 2].map((index) => Object.keys(reponses).filter((joueurId) => reponses[joueurId].vote === index));
  return { ...vue, votants, classement: classement(salle) };
}

export function vueJoueur(salle, joueur) {
  if (!participe(salle, joueur.id)) return { ecran: 'attente_question' };
  const { phase, reponses, serie } = salle.etatMode;
  const base = { serie, tempsRestantMs: tempsRestantMs(salle, echeance) };
  if (phase === 'ecriture') return { ...base, ecran: reponses[joueur.id] ? 'patienter' : 'ecrire' };
  const passage = vuePassage(salle);
  const estAuteur = passage.auteurId === joueur.id;
  if (phase === 'vote') {
    if (estAuteur) return { ...base, ...passage, ecran: 'bluffer' };
    return { ...base, ...passage, ecran: reponses[joueur.id] ? 'patienter' : 'voter' };
  }
  return { ...base, ...passage, ecran: 'resultat', estAuteur, points: pointsGagnes(salle, joueur.id), rang: rangDe(salle, joueur) };
}
