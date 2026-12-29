// Mode Rébus d'emojis (docs/modes/rebus.md) : quelques emojis sur la TV, une réponse à taper. On
// essaie autant qu'on veut ; deux indices arrivent avec le temps.
import {
  classement as classementCommun, cleReponse, echeanceDePhase, listerAttendus, melanger, noterQuestionsVues, optionsParDefaut, participe,
  phaseEnCours, questionCourante, questionSuivanteOuPodium, rangDe, tempsRestantMs, texteLongueur, tousOntRepondu, validerOptions, vueOptions,
} from './commun.js';
import { lecteurDeBanque } from './manches.js';

export const id = 'rebus';
export const nom = 'Rébus d\'emojis';
export const regleCourte = 'Trois emojis, une réponse à taper. Les fautes d\'orthographe sont pardonnées.';
export const joueursMin = 2;
// Reprise après une pause de l'hôte : toutes les heures de etatMode avancent d'autant.
export { decalerHeures } from './commun.js';

const CHOIX = { longueurs: [5, 8, 12], unite: ['rébus', 'rébus'], temps: [30, 45, 60] };
export const LIBELLES_CATEGORIE = {
  films: 'Films', lieux: 'Lieux', expressions: 'Expressions', personnages: 'Personnages', metiers: 'Métiers', table: 'À table',
};
export const DUREE_REVELATION_MS = 9000;
// Part du temps écoulée à l'arrivée de chaque indice : la forme de la réponse, puis ses initiales.
export const MOMENTS_INDICES = [0.4, 0.7];
export const POINTS_MAX = 1000;
export const POINTS_MIN = 200;
const LONGUEUR_MAX = 60;

export const banqueRebus = lecteurDeBanque('rebus.json');

// ---------- Réglages de l'hôte ----------

export const reglagesParDefaut = () => ({ ...optionsParDefaut(CHOIX), categories: Object.keys(LIBELLES_CATEGORIE) });

export function validerReglages(donnees) {
  const options = validerOptions(CHOIX, donnees);
  const categories = donnees?.categories;
  if (!options || !Array.isArray(categories)) return null;
  const propres = Object.keys(LIBELLES_CATEGORIE).filter((categorie) => categories.includes(categorie));
  if (propres.length === 0 || propres.length !== categories.length) return null;
  return { ...options, categories: propres };
}

const lire = (salle) => salle.reglagesMode?.[id] ?? reglagesParDefaut();

export function vueReglages(salle) {
  const reglages = lire(salle);
  const { categories, longueur, temps } = reglages;
  const vue = vueOptions(CHOIX, reglages);
  const tout = categories.length === Object.keys(LIBELLES_CATEGORIE).length;
  const resumeCategories = tout ? 'Toutes les catégories' : categories.map((categorie) => LIBELLES_CATEGORIE[categorie]).join(' + ');
  return {
    titre: 'Options',
    valeurs: reglages,
    resume: `${resumeCategories} · ${texteLongueur(CHOIX, longueur)} · ${temps} s`,
    options: { ...vue.options, categories: Object.entries(LIBELLES_CATEGORIE).map(([cle, libelle]) => ({ id: cle, libelle })) },
  };
}

// ---------- Correction (fonctions pures) ----------

// Les petits mots ne comptent pas : « tomber dans pommes » vaut « tomber dans les pommes ».
const PETITS_MOTS = new Set(['c', 'est', 'le', 'la', 'les', 'l', 'un', 'une', 'des', 'du', 'de', 'd', 'au', 'aux', 'a', 'en', 'et', 'se', 's', 'dans']);
// Une expression se donne avec ou sans son premier verbe : « (avoir) un chat dans la gorge ».
const VERBES_EN_TETE = new Set(['avoir', 'etre']);

// Forme comparable, sans espaces : « chicken run » vaut « chickenrun ».
export function cleRebus(texte) {
  const mots = cleReponse(texte).split(' ').map((mot) => (mot === 'st' ? 'saint' : mot));
  const utiles = mots.filter((mot) => !PETITS_MOTS.has(mot));
  const gardes = utiles.length > 1 && VERBES_EN_TETE.has(utiles[0]) ? utiles.slice(1) : utiles;
  // Une réponse faite de petits mots seulement est gardée telle quelle.
  return (gardes.length ? gardes : mots).join('');
}

// Nombre de fautes entre deux mots : lettre en trop, en moins, changée, ou deux lettres inversées.
export function fautes(a, b) {
  const d = Array.from({ length: a.length + 1 }, (_, i) => [i, ...Array(b.length).fill(0)]);
  for (let j = 0; j <= b.length; j++) d[0][j] = j;
  for (let i = 1; i <= a.length; i++) {
    for (let j = 1; j <= b.length; j++) {
      d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
      if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) d[i][j] = Math.min(d[i][j], d[i - 2][j - 2] + 1);
    }
  }
  return d[a.length][b.length];
}

// Fautes permises selon la longueur : aucune sur un mot très court, trois sur une longue expression.
export function fautesPermises(longueur) {
  if (longueur <= 3) return 0;
  if (longueur <= 7) return 1;
  return longueur <= 16 ? 2 : 3;
}

const chiffresDe = (cle) => cle.replace(/\D/g, '');

const formesDe = ({ reponse, variantes }) => [reponse, ...variantes].map(cleRebus);
const ecartAvec = (rebus, cle) => Math.min(...formesDe(rebus).map((forme) => fautes(cle, forme)));

// « Plombier » est à deux lettres de « Pompier », mais c'est la réponse d'un autre rébus.
const plusProcheDUnAutre = (rebus, cle, banque) => {
  const ecart = ecartAvec(rebus, cle);
  return ecart > 0 && banque.some((autre) => autre.reponse !== rebus.reponse && ecartAvec(autre, cle) < ecart);
};

// 'juste', 'presque' (on brûle) ou 'faux'. Un nombre, lui, doit être le bon.
export function juger(rebus, texte, banque = []) {
  const cle = cleRebus(texte);
  if (plusProcheDUnAutre(rebus, cle, banque)) return 'faux';
  let presque = false;
  for (const attendue of formesDe(rebus)) {
    const ecart = fautes(cle, attendue);
    if (chiffresDe(cle) === chiffresDe(attendue) && ecart <= fautesPermises(attendue.length)) return 'juste';
    const contient = attendue.length >= 8 && cle.length >= 5 && attendue.includes(cle);
    if (contient || (attendue.length > 4 && ecart <= fautesPermises(attendue.length) + 1)) presque = true;
  }
  return presque ? 'presque' : 'faux';
}

export function pointsPourTrouver(tempsMs, dureeMs) {
  const reste = Math.max(0, 1 - tempsMs / dureeMs);
  return Math.round(POINTS_MIN + (POINTS_MAX - POINTS_MIN) * reste);
}

// La réponse en tirets, avec ses initiales au deuxième indice : « L_ R__ l___ ».
export function masquer(reponse, avecInitiales) {
  return reponse.replace(/[\p{L}\p{N}]+/gu, (mot) => (avecInitiales ? mot[0] + '_'.repeat(mot.length - 1) : '_'.repeat(mot.length)));
}

// ---------- Tirage ----------

// Les catégories tournent. Dans chacune, d'abord les rébus pas encore vus dans la soirée.
export function tirerRebus(banque, categories, vus, nombre) {
  const parCategorie = Object.fromEntries(categories.map((categorie) => {
    const siens = melanger(banque.filter((rebus) => rebus.categorie === categorie));
    return [categorie, [...siens.filter((rebus) => !vus.includes(rebus.id)), ...siens.filter((rebus) => vus.includes(rebus.id))]];
  }));
  const ordre = melanger(categories);
  return Array.from({ length: nombre }, (_, i) => parCategorie[ordre[i % ordre.length]].shift());
}

// ---------- Déroulé ----------

export function demarrerPartie(salle) {
  for (const joueur of salle.joueurs) joueur.score = 0;
  const { longueur, temps, categories } = lire(salle);
  const questions = tirerRebus(banqueRebus(), categories, salle.questionsVues, longueur);
  noterQuestionsVues(salle, questions);
  salle.etatMode = { questions, dureeQuestionMs: temps * 1000 };
  ouvrirRebus(salle, 0);
}

// reponses : ceux qui ont trouvé. essais : la dernière erreur de chacun.
function ouvrirRebus(salle, index) {
  Object.assign(salle.etatMode, {
    phase: 'question', indexQuestion: index, debutPhaseA: Date.now(), indices: 0, attendus: listerAttendus(salle), reponses: {}, essais: {},
  });
}

function reveler(salle) {
  Object.assign(salle.etatMode, { phase: 'revelation', debutPhaseA: Date.now() });
  for (const joueur of salle.joueurs) joueur.score += pointsGagnes(salle, joueur.id);
}

const pointsGagnes = (salle, joueurId) => salle.etatMode.reponses[joueurId]?.points ?? 0;

export function enregistrerReponse(salle, joueurId, contenu) {
  const { etatMode } = salle;
  if (phaseEnCours(salle) !== 'question' || !participe(salle, joueurId) || etatMode.reponses[joueurId]) return false;
  const texte = contenu?.texte;
  if (typeof texte !== 'string' || texte.length > LONGUEUR_MAX || cleReponse(texte) === '') return false;
  const propre = texte.trim();
  const verdict = juger(questionCourante(salle), propre, banqueRebus());
  if (verdict === 'juste') {
    etatMode.reponses[joueurId] = { texte: propre, points: pointsPourTrouver(Date.now() - etatMode.debutPhaseA, etatMode.dureeQuestionMs) };
  } else {
    etatMode.essais[joueurId] = { texte: propre, presque: verdict === 'presque', nombre: (etatMode.essais[joueurId]?.nombre ?? 0) + 1 };
  }
  return true;
}

export function verifierFinAnticipee(salle) {
  if (phaseEnCours(salle) === 'question' && tousOntRepondu(salle)) reveler(salle);
}

export function suivant(salle) {
  if (phaseEnCours(salle) !== 'revelation') return false;
  questionSuivanteOuPodium(salle, ouvrirRebus);
  return true;
}

const finDePhase = (salle) => echeanceDePhase(salle, { question: salle.etatMode.dureeQuestionMs, revelation: DUREE_REVELATION_MS });

// Pendant la question : le prochain indice, puis la fin.
export function echeance(salle) {
  const { indices, debutPhaseA, dureeQuestionMs } = salle.etatMode;
  if (phaseEnCours(salle) === 'question' && indices < MOMENTS_INDICES.length) return debutPhaseA + dureeQuestionMs * MOMENTS_INDICES[indices];
  return finDePhase(salle);
}

export function avancer(salle) {
  const { etatMode } = salle;
  if (phaseEnCours(salle) !== 'question') suivant(salle);
  else if (etatMode.indices < MOMENTS_INDICES.length) etatMode.indices += 1;
  else reveler(salle);
}

export function classement(salle) {
  return classementCommun(salle, pointsGagnes);
}

// ---------- Vues ----------

function vueCommune(salle) {
  const { phase, indexQuestion, questions, indices } = salle.etatMode;
  const { emojis, categorie, reponse } = questionCourante(salle);
  return {
    phase,
    numero: indexQuestion + 1,
    total: questions.length,
    tempsRestantMs: tempsRestantMs(salle, finDePhase),
    emojis,
    categorie: LIBELLES_CATEGORIE[categorie],
    indice: indices > 0 ? masquer(reponse, indices > 1) : null,
    ...(phase === 'revelation' && { reponse }),
  };
}

export function vueTv(salle) {
  const phase = phaseEnCours(salle);
  if (salle.etat === 'podium') return { classement: classement(salle) };
  if (!phase) return {};
  const { reponses, essais } = salle.etatMode;
  const vue = { ...vueCommune(salle), ontRepondu: Object.keys(reponses) };
  if (phase === 'question') return { ...vue, essais: Object.values(essais).reduce((total, { nombre }) => total + nombre, 0) };
  const perles = Object.entries(essais).filter(([joueurId]) => !reponses[joueurId]).map(([joueurId, { texte }]) => ({ joueurId, texte }));
  return { ...vue, perles, classement: classement(salle) };
}

export function vueJoueur(salle, joueur) {
  if (!participe(salle, joueur.id)) return { ecran: 'attente_question' };
  const { reponses, essais } = salle.etatMode;
  const { phase, ...base } = vueCommune(salle);
  const trouve = reponses[joueur.id];
  if (phase === 'revelation') return { ...base, ecran: 'resultat', trouve: Boolean(trouve), points: pointsGagnes(salle, joueur.id), rang: rangDe(salle, joueur) };
  if (trouve) return { ...base, ecran: 'trouve', texte: trouve.texte, points: trouve.points };
  return { ...base, ecran: 'deviner', dernier: essais[joueur.id] ?? null };
}
