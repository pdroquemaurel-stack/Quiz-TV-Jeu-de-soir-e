// Mode Même réponse (docs/modes/meme-reponse.md).
import { readFileSync } from 'node:fs';
import {
  classement as classementCommun, cleReponse, creerOptions, echeanceDePhase, listerAttendus,
  noterQuestionsVues, participe, phaseEnCours, questionCourante, questionSuivanteOuPodium, rangDe,
  tempsRestantMs, tirerQuestions, tousOntRepondu,
} from './commun.js';

export const id = 'meme-reponse';
export const nom = 'Même réponse';
export const regleCourte = 'Marque des points en donnant la même réponse que les autres. L\'originalité ne paie pas.';
export const joueursMin = 3;
// Reprise après une pause de l'hôte : toutes les heures de etatMode avancent d'autant.
export { decalerHeures } from './commun.js';

export const NOMBRE_QUESTIONS = 10;
export const DUREE_SAISIE_MS = 30000;
export const DUREE_RESULTATS_MS = 12000;
export const POINTS_PAR_JOUEUR = 100;
export const BONUS_EN_TETE = 300;
export const LONGUEUR_MAX_REPONSE = 30;

// Lue au premier lancement seulement : scripts/verifier-meme-reponse.js importe ce fichier
// pour ses constantes, et doit pouvoir signaler lui-même un fichier illisible.
let banque = null;

export function banqueMemeReponse() {
  banque ??= JSON.parse(readFileSync(new URL('../../data/meme-reponse.json', import.meta.url), 'utf8'));
  return banque;
}

// ---------- Règles pures ----------

// Clé de chaque forme connue (réponse ou variante) → libellé de sa réponse connue. Gardé par
// question : les groupes sont recalculés pour chaque téléphone à chaque diffusion.
const libellesParQuestion = new WeakMap();

function libellesConnus(question) {
  if (libellesParQuestion.has(question)) return libellesParQuestion.get(question);
  const libelles = new Map();
  libellesParQuestion.set(question, libelles);
  for (const connue of question.reponses) {
    for (const forme of [connue.reponse, ...connue.variantes]) libelles.set(cleReponse(forme), connue.reponse);
  }
  return libelles;
}

export function pointsDuGroupe(taille, enTete) {
  if (taille < 2) return 0;
  return POINTS_PAR_JOUEUR * taille + (enTete ? BONUS_EN_TETE : 0);
}

// Regroupe les réponses de même clé, rattachées à une réponse connue si possible.
// Tri : du plus grand groupe au plus petit, puis par ordre d'arrivée de la première réponse.
export function formerGroupes(reponses, question) {
  const connus = libellesConnus(question);
  const groupes = new Map();
  for (const [joueurId, { texte }] of Object.entries(reponses)) {
    const cle = cleReponse(texte);
    const libelle = connus.get(cle) ?? texte;
    // Toutes les formes d'une réponse connue se rangent sous la clé de son libellé.
    const cleGroupe = connus.has(cle) ? cleReponse(libelle) : cle;
    if (!groupes.has(cleGroupe)) groupes.set(cleGroupe, { libelle, joueurs: [] });
    groupes.get(cleGroupe).joueurs.push(joueurId);
  }
  const liste = [...groupes.values()].map((groupe) => ({ ...groupe, taille: groupe.joueurs.length }));
  const maximum = Math.max(0, ...liste.map((groupe) => groupe.taille));
  return liste
    .map((groupe) => {
      const enTete = groupe.taille >= 2 && groupe.taille === maximum;
      return { ...groupe, enTete, points: pointsDuGroupe(groupe.taille, enTete) };
    })
    .sort((a, b) => b.taille - a.taille);
}

// ---------- Déroulé ----------

export function demarrerPartie(salle) {
  for (const joueur of salle.joueurs) joueur.score = 0;
  const questions = tirerQuestions(banqueMemeReponse(), salle.questionsVues, options.lire(salle).longueur);
  noterQuestionsVues(salle, questions);
  salle.etatMode = { questions };
  demarrerQuestion(salle, 0);
}

function demarrerQuestion(salle, index) {
  salle.etatMode.phase = 'saisie';
  salle.etatMode.indexQuestion = index;
  salle.etatMode.debutPhaseA = Date.now();
  salle.etatMode.reponses = {};
  salle.etatMode.attendus = listerAttendus(salle);
}

// Renvoie true si la réponse est acceptée : un texte de 1 à 30 caractères, de clé non vide.
export function enregistrerReponse(salle, joueurId, texte) {
  if (phaseEnCours(salle) !== 'saisie' || !participe(salle, joueurId)) return false;
  if (salle.etatMode.reponses[joueurId] || typeof texte !== 'string') return false;
  const propre = texte.trim();
  if (propre.length > LONGUEUR_MAX_REPONSE || cleReponse(propre) === '') return false;
  salle.etatMode.reponses[joueurId] = { texte: propre, recuA: Date.now() };
  return true;
}

// Appelée après chaque réponse et chaque déconnexion.
export function verifierFinAnticipee(salle) {
  if (phaseEnCours(salle) === 'saisie' && tousOntRepondu(salle)) montrerResultats(salle);
}

function groupes(salle) {
  return formerGroupes(salle.etatMode.reponses, questionCourante(salle));
}

function groupeDe(salle, joueurId) {
  return groupes(salle).find((groupe) => groupe.joueurs.includes(joueurId));
}

// Les points n'existent qu'à partir des résultats.
function pointsGagnes(salle, joueurId) {
  if (salle.etatMode.phase !== 'resultats') return 0;
  return groupeDe(salle, joueurId)?.points ?? 0;
}

export function montrerResultats(salle) {
  salle.etatMode.phase = 'resultats';
  salle.etatMode.debutPhaseA = Date.now();
  for (const joueur of salle.joueurs) joueur.score += pointsGagnes(salle, joueur.id);
}

export function passerALaSuite(salle) {
  questionSuivanteOuPodium(salle, demarrerQuestion);
}

// « Suivant » de l'hôte. Renvoie true si quelque chose a changé.
export function suivant(salle) {
  if (phaseEnCours(salle) !== 'resultats') return false;
  passerALaSuite(salle);
  return true;
}

// Options de l'hôte : nombre de questions et temps pour la saisie (en s).
const options = creerOptions(id, {
  longueurs: [5, NOMBRE_QUESTIONS, 15], unite: ['question', 'questions'], temps: [20, DUREE_SAISIE_MS / 1000, 45],
});
export const { reglagesParDefaut, validerReglages, vueReglages } = options;

// Le temps pour la saisie est une option de l'hôte, qui ne change pas pendant la partie.
export function echeance(salle) {
  const dureeReponseMs = options.lire(salle).temps * 1000;
  return echeanceDePhase(salle, { saisie: dureeReponseMs, resultats: DUREE_RESULTATS_MS });
}

// Appelée quand l'échéance est atteinte.
export function avancer(salle) {
  const phase = phaseEnCours(salle);
  if (phase === 'saisie') montrerResultats(salle);
  else if (phase === 'resultats') passerALaSuite(salle);
}

export function classement(salle) {
  return classementCommun(salle, pointsGagnes);
}

// ---------- Vues ----------

// Ce que reçoit la TV : aucun texte de réponse avant les résultats, jamais les réponses connues.
export function vueTv(salle) {
  const phase = phaseEnCours(salle);
  if (phase === 'saisie') return vueQuestion(salle);
  if (phase === 'resultats') return { ...vueQuestion(salle), ...vueResultats(salle) };
  if (salle.etat === 'podium') return { classement: classement(salle) };
  return {};
}

function vueQuestion(salle) {
  const { phase, questions, indexQuestion, reponses } = salle.etatMode;
  return {
    phase,
    numero: indexQuestion + 1,
    total: questions.length,
    question: { texte: questionCourante(salle).texte },
    ontRepondu: Object.keys(reponses),
    tempsRestantMs: tempsRestantMs(salle, echeance),
  };
}

// Unanimité : toutes les réponses données forment un seul groupe d'au moins 2 joueurs.
function vueResultats(salle) {
  const { attendus, reponses } = salle.etatMode;
  const liste = groupes(salle);
  return {
    groupes: liste,
    sansReponse: attendus.filter((joueurId) => !reponses[joueurId]),
    unanimite: liste.length === 1 && liste[0].taille >= 2,
    classement: classement(salle),
  };
}

// Écran du téléphone pendant une partie : jamais la réponse d'un autre joueur.
export function vueJoueur(salle, joueur) {
  if (!participe(salle, joueur.id)) return { ecran: 'attente_question' };
  const {
    phase, questions, indexQuestion, reponses,
  } = salle.etatMode;
  const reponse = reponses[joueur.id];
  const numero = indexQuestion + 1;
  if (phase === 'saisie') {
    if (reponse) return { ecran: 'reponse_envoyee', numero, texte: reponse.texte };
    const question = { texte: questionCourante(salle).texte };
    return { ecran: 'repondre', numero, total: questions.length, question };
  }
  const groupe = groupeDe(salle, joueur.id);
  return {
    ecran: 'resultat',
    numero,
    texte: reponse?.texte ?? null,
    libelle: groupe?.libelle ?? null,
    taille: groupe?.taille ?? 0,
    enTete: groupe?.enTete ?? false,
    points: groupe?.points ?? 0,
    rang: rangDe(salle, joueur),
  };
}
