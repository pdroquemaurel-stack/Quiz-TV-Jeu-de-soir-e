// Mode Le téléphone dessiné (docs/modes/telephone-dessine.md) : chacun écrit une phrase, le suivant
// la dessine, le suivant devine le dessin, etc. La TV repasse ensuite chaque chaîne, et on vote.
import { readFileSync } from 'node:fs';
import {
  classement as classementCommun, cleReponse, creerOptions, echeanceDePhase, listerAttendus,
  melanger, noterQuestionsVues, participe, passerAuPodium, phaseEnCours, rangDe, tempsRestantMs, tirerQuestions, tousOntRepondu,
} from './commun.js';
import { appliquerTout, creerDessin } from '../dessin.js';

export const id = 'telephone-dessine';
export const nom = 'Le téléphone dessiné';
export const regleCourte = 'Une phrase, un dessin, une phrase… À la fin, plus rien n\'a de sens. C\'est le but.';
export const joueursMin = 3;
// Reprise après une pause de l'hôte : toutes les heures de etatMode avancent d'autant.
export { decalerHeures } from './commun.js';

export const DUREE_ECRITURE_MS = 45000;
export const DUREE_TEXTE_MS = 4500;
export const DUREE_DESSIN_FILM_MS = 7500;
export const DUREE_VOTE_MS = 20000;
export const DUREE_BILAN_MS = 7000;
export const LONGUEUR_MAX_TEXTE = 70;
export const POINTS_VOTE = 300;
export const POINTS_INTACT = 500;
const NB_IDEES = 3;

// Lue au premier lancement : le script de vérification signale lui-même un fichier illisible.
let banque = null;

export function banqueTelephoneDessine() {
  banque ??= JSON.parse(readFileSync(new URL('../../data/telephone-dessine.json', import.meta.url), 'utf8'));
  return banque;
}

// Longueur : le nombre d'étapes d'une chaîne. Temps : pour dessiner.
const options = creerOptions(id, { longueurs: [3, 5, 7], unite: ['étape', 'étapes'], temps: [45, 60, 90] });
export const { reglagesParDefaut, validerReglages, vueReglages } = options;

// ---------- Règles pures ----------

// Un joueur ne voit jamais deux fois la même chaîne, et la chaîne finit toujours par une phrase :
// un nombre impair d'étapes, au plus le nombre de joueurs.
export function nombreEtapes(nombreJoueurs, longueur) {
  const max = Math.min(nombreJoueurs, longueur);
  return max % 2 === 1 ? max : max - 1;
}

export const estDessin = (etape) => etape % 2 === 1;

// La chaîne tenue par un joueur à une étape, selon sa place dans l'ordre.
export const chaineDe = (place, etape, nombreJoueurs) => (place - etape + nombreJoueurs * 10) % nombreJoueurs;

// La phrase de départ est-elle arrivée intacte ?
export function estIntacte(chaine) {
  return !chaine.at(-1).absent && cleReponse(chaine[0].texte) === cleReponse(chaine.at(-1).texte);
}

// ---------- Étapes : écrire, dessiner, deviner ----------

export function demarrerPartie(salle) {
  for (const joueur of salle.joueurs) joueur.score = 0;
  const { longueur, temps } = options.lire(salle);
  const attendus = melanger(listerAttendus(salle));
  const idees = tirerQuestions(banqueTelephoneDessine(), salle.questionsVues, attendus.length * NB_IDEES);
  noterQuestionsVues(salle, idees);
  salle.etatMode = {
    attendus,
    etapes: nombreEtapes(attendus.length, longueur),
    dureeDessinMs: temps * 1000,
    idees: Object.fromEntries(attendus.map((joueurId, i) => [
      joueurId, idees.slice(i * NB_IDEES, (i + 1) * NB_IDEES).map(({ phrase }) => phrase),
    ])),
    // Une chaîne par joueur : [{ auteur, texte } ou { auteur, operations }].
    chaines: attendus.map(() => []),
  };
  ouvrirEtape(salle, 0);
}

function ouvrirEtape(salle, etape) {
  Object.assign(salle.etatMode, {
    phase: estDessin(etape) ? 'dessin' : 'ecriture', debutPhaseA: Date.now(), etape, reponses: {}, dessins: {},
  });
  if (!estDessin(etape)) return;
  for (const joueurId of salle.etatMode.attendus) salle.etatMode.dessins[joueurId] = creerDessin();
}

function maChaine(salle, joueurId) {
  const { attendus, etape, chaines } = salle.etatMode;
  return chaines[chaineDe(attendus.indexOf(joueurId), etape, attendus.length)];
}

// Ce que chacun a rendu entre dans sa chaîne. Une phrase manquante reprend la dernière connue,
// un dessin manquant laisse une feuille blanche.
function cloreEtape(salle) {
  const { etatMode } = salle;
  for (const joueurId of etatMode.attendus) {
    const chaine = maChaine(salle, joueurId);
    if (estDessin(etatMode.etape)) {
      const { operations } = etatMode.dessins[joueurId];
      chaine.push({ auteur: joueurId, operations, absent: operations.length === 0 });
      continue;
    }
    const reponse = etatMode.reponses[joueurId];
    const secours = chaine.findLast((maillon) => maillon.texte)?.texte ?? etatMode.idees[joueurId][0];
    chaine.push({ auteur: joueurId, texte: reponse?.texte ?? secours, absent: !reponse });
  }
  if (etatMode.etape + 1 < etatMode.etapes) ouvrirEtape(salle, etatMode.etape + 1);
  else ouvrirFilm(salle, 0);
}

// ---------- Le film des chaînes, puis le vote ----------

function ouvrirFilm(salle, indexChaine) {
  if (indexChaine >= salle.etatMode.chaines.length) {
    passerAuPodium(salle);
    return;
  }
  Object.assign(salle.etatMode, { phase: 'film', debutPhaseA: Date.now(), indexChaine, indexMaillon: 0, reponses: {} });
}

function maillonSuivant(salle) {
  const { etatMode } = salle;
  if (etatMode.indexMaillon + 1 < etatMode.etapes) {
    etatMode.indexMaillon += 1;
    etatMode.debutPhaseA = Date.now();
    return;
  }
  Object.assign(etatMode, { phase: 'vote', debutPhaseA: Date.now() });
  verifierFinAnticipee(salle);
}

const chaineEnCours = (salle) => salle.etatMode.chaines[salle.etatMode.indexChaine];

// Les maillons pour lesquels un joueur peut voter : jamais le sien, ni un maillon manquant.
function votesPossibles(salle, joueurId) {
  return chaineEnCours(salle)
    .map(({ auteur, absent }, index) => (absent || auteur === joueurId ? -1 : index))
    .filter((index) => index >= 0);
}

function pointsGagnes(salle, joueurId) {
  const { phase, reponses } = salle.etatMode;
  if (phase !== 'bilan') return 0;
  const chaine = chaineEnCours(salle);
  const place = chaine.findIndex((maillon) => maillon.auteur === joueurId && !maillon.absent);
  if (place < 0) return 0;
  const votes = Object.values(reponses).filter((reponse) => reponse.vote === place).length;
  return votes * POINTS_VOTE + (estIntacte(chaine) ? POINTS_INTACT : 0);
}

function ouvrirBilan(salle) {
  Object.assign(salle.etatMode, { phase: 'bilan', debutPhaseA: Date.now() });
  for (const joueur of salle.joueurs) joueur.score += pointsGagnes(salle, joueur.id);
}

// ---------- Contrat du registre ----------

// { texte } en écriture, { fini: true } en dessin, { vote: index } au vote.
export function enregistrerReponse(salle, joueurId, contenu) {
  const phase = phaseEnCours(salle);
  const { etatMode } = salle;
  if (!phase || typeof contenu !== 'object' || contenu === null || !participe(salle, joueurId) || etatMode.reponses[joueurId]) return false;
  if (phase === 'ecriture') {
    if (typeof contenu.texte !== 'string') return false;
    const texte = contenu.texte.trim();
    if (texte.length > LONGUEUR_MAX_TEXTE || cleReponse(texte) === '') return false;
    etatMode.reponses[joueurId] = { texte };
    return true;
  }
  if (phase === 'dessin' && contenu.fini === true) {
    etatMode.reponses[joueurId] = { fini: true };
    return true;
  }
  if (phase === 'vote' && votesPossibles(salle, joueurId).includes(contenu.vote)) {
    etatMode.reponses[joueurId] = { vote: contenu.vote };
    return true;
  }
  return false;
}

// Dessins : { operations } du dessinateur, gardés ici seulement. { demander: true } renvoie au
// dessinateur sa feuille, à celui qui devine le dessin reçu, à la TV ceux de la chaîne montrée.
export function recevoirDirect(salle, joueurId, donnees) {
  const { etatMode } = salle;
  const phase = phaseEnCours(salle);
  if (!phase) return null;
  if (joueurId === null) {
    if (donnees?.demander !== true || !['film', 'vote', 'bilan'].includes(phase)) return null;
    return { moi: { cle: etatMode.indexChaine, chaine: chaineEnCours(salle).map(({ operations }) => operations ?? null) } };
  }
  if (!participe(salle, joueurId)) return null;
  if (donnees?.demander === true) {
    if (phase === 'dessin') return { moi: { cle: etatMode.etape, tout: etatMode.dessins[joueurId].operations } };
    if (phase === 'ecriture' && etatMode.etape > 0) return { moi: { cle: etatMode.etape, tout: maChaine(salle, joueurId).at(-1).operations } };
    return null;
  }
  if (phase === 'dessin' && !etatMode.reponses[joueurId]) appliquerTout(etatMode.dessins[joueurId], donnees?.operations);
  return null;
}

export function verifierFinAnticipee(salle) {
  const phase = phaseEnCours(salle);
  if (phase === 'ecriture' || phase === 'dessin') {
    if (tousOntRepondu(salle)) cloreEtape(salle);
  } else if (phase === 'vote') {
    const { attendus, reponses } = salle.etatMode;
    const manquants = salle.joueurs.filter((joueur) => joueur.connecte && attendus.includes(joueur.id)
      && !reponses[joueur.id] && votesPossibles(salle, joueur.id).length > 0);
    if (manquants.length === 0) ouvrirBilan(salle);
  }
}

// « Suivant » de l'hôte pendant le film et le bilan.
export function suivant(salle) {
  const phase = phaseEnCours(salle);
  if (phase === 'film') maillonSuivant(salle);
  else if (phase === 'bilan') ouvrirFilm(salle, salle.etatMode.indexChaine + 1);
  else return false;
  return true;
}

export function echeance(salle) {
  const { dureeDessinMs, indexMaillon } = salle.etatMode;
  return echeanceDePhase(salle, {
    ecriture: DUREE_ECRITURE_MS,
    dessin: dureeDessinMs,
    film: estDessin(indexMaillon) ? DUREE_DESSIN_FILM_MS : DUREE_TEXTE_MS,
    vote: DUREE_VOTE_MS,
    bilan: DUREE_BILAN_MS,
  });
}

export function avancer(salle) {
  const phase = phaseEnCours(salle);
  if (phase === 'ecriture' || phase === 'dessin') cloreEtape(salle);
  else if (phase === 'vote') ouvrirBilan(salle);
  else suivant(salle);
}

export function classement(salle) {
  return classementCommun(salle, pointsGagnes);
}

// ---------- Vues ----------

const pseudoDe = (salle, joueurId) => salle.joueurs.find((joueur) => joueur.id === joueurId)?.pseudo ?? '?';

function vueMaillon(salle, { auteur, texte, absent }) {
  return { auteur: pseudoDe(salle, auteur), auteurId: auteur, texte: texte ?? null, absent };
}

export function vueTv(salle) {
  const phase = phaseEnCours(salle);
  if (salle.etat === 'podium') return { classement: classement(salle) };
  if (!phase) return {};
  const { etape, etapes, reponses, indexChaine, indexMaillon, chaines } = salle.etatMode;
  const vue = { phase, etapes, tempsRestantMs: tempsRestantMs(salle, echeance) };
  if (phase === 'ecriture' || phase === 'dessin') return { ...vue, numero: etape + 1, ontRepondu: Object.keys(reponses), attendus: salle.etatMode.attendus };
  const chaine = chaineEnCours(salle);
  Object.assign(vue, { indexChaine, total: chaines.length, proprietaire: pseudoDe(salle, chaine[0].auteur) });
  // Les maillons à venir ne partent pas : la TV ne doit rien pouvoir montrer trop tôt.
  if (phase === 'film') return { ...vue, indexMaillon, maillon: vueMaillon(salle, chaine[indexMaillon]) };
  const votes = (index) => Object.values(reponses).filter((reponse) => reponse.vote === index).length;
  vue.maillons = chaine.map((maillon, index) => ({ ...vueMaillon(salle, maillon), votes: phase === 'bilan' ? votes(index) : null }));
  if (phase === 'vote') return { ...vue, ontRepondu: Object.keys(reponses) };
  return { ...vue, intacte: estIntacte(chaine), classement: classement(salle) };
}

export function vueJoueur(salle, joueur) {
  if (!participe(salle, joueur.id)) return { ecran: 'attente_question' };
  const { phase, etape, etapes, reponses, idees } = salle.etatMode;
  const base = { numero: etape + 1, etapes, tempsRestantMs: tempsRestantMs(salle, echeance) };
  const repondu = Boolean(reponses[joueur.id]);
  if (phase === 'ecriture') {
    if (repondu) return { ...base, ecran: 'patienter' };
    return etape === 0 ? { ...base, ecran: 'ecrire', idees: idees[joueur.id] } : { ...base, ecran: 'deviner' };
  }
  if (phase === 'dessin') {
    return repondu ? { ...base, ecran: 'patienter' } : { ...base, ecran: 'dessiner', texte: maChaine(salle, joueur.id).at(-1).texte };
  }
  if (phase === 'film') return { ...base, ecran: 'regarder' };
  const chaine = chaineEnCours(salle);
  if (phase === 'vote') {
    const candidats = votesPossibles(salle, joueur.id).map((index) => ({
      index, auteur: pseudoDe(salle, chaine[index].auteur), texte: chaine[index].texte ?? null,
    }));
    return repondu || candidats.length === 0 ? { ...base, ecran: 'patienter' } : { ...base, ecran: 'voter', candidats };
  }
  return { ...base, ecran: 'bilan', points: pointsGagnes(salle, joueur.id), rang: rangDe(salle, joueur) };
}
