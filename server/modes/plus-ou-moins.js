// Mode Plus ou moins (docs/modes/plus-ou-moins.md) : deux variantes, mélangées ou non. La deuxième
// valeur est-elle plus haute ou plus basse ? Cette équation est-elle exacte ou fausse ?
import { melanger, optionsParDefaut, texteLongueur, validerOptions, vueOptions } from './commun.js';
import { creerModeQuestions, lecteurDeBanque } from './manches.js';
import { calculerPoints } from './quiz.js';
import { tirerEquations } from './equations.js';

export const id = 'plus-ou-moins';
export const nom = 'Plus ou moins';
export const regleCourte = 'Plus haut ou plus bas ? Exact ou faux ? Deux boutons, et peu de temps.';
export const joueursMin = 2;

const CHOIX = { longueurs: [10, 15, 25], unite: ['question', 'questions'], temps: [6, 8, 12] };
export const VARIANTES = { melange: 'Les deux', valeurs: 'Plus ou moins', equations: 'Exact ou faux' };
export const NIVEAUX = { 1: 'Facile', 2: 'Moyen', 3: 'Difficile' };
// Le temps de lire la question : il ne coûte rien.
export const TEMPS_DE_LECTURE_MS = 1500;
export const DUREE_REVELATION_MS = 5500;

export const banquePlusOuMoins = lecteurDeBanque('plus-ou-moins.json');

// ---------- Réglages de l'hôte ----------

export const reglagesParDefaut = () => ({ ...optionsParDefaut(CHOIX), variante: 'melange', niveaux: [1, 2, 3] });

export function validerReglages(donnees) {
  const options = validerOptions(CHOIX, donnees);
  const { variante, niveaux } = donnees ?? {};
  if (!options || !Object.hasOwn(VARIANTES, variante) || !Array.isArray(niveaux)) return null;
  const propres = [1, 2, 3].filter((niveau) => niveaux.includes(niveau));
  if (propres.length === 0 || propres.length !== niveaux.length) return null;
  return { ...options, variante, niveaux: propres };
}

const lire = (salle) => salle.reglagesMode?.[id] ?? reglagesParDefaut();

export function vueReglages(salle) {
  const reglages = lire(salle);
  const vue = vueOptions(CHOIX, reglages);
  return {
    titre: 'Options',
    valeurs: reglages,
    resume: `${VARIANTES[reglages.variante]} · ${texteLongueur(CHOIX, reglages.longueur)} · ${reglages.temps} s`,
    options: {
      ...vue.options,
      variantes: Object.entries(VARIANTES).map(([cle, libelle]) => ({ id: cle, libelle })),
      niveaux: Object.entries(NIVEAUX).map(([cle, libelle]) => ({ id: Number(cle), libelle })),
    },
  };
}

// ---------- Tirage ----------

// Deux valeurs assez éloignées pour que la réponse ne se discute pas.
export function assezLoin({ ecartMin, ecartPourcent }, a, b) {
  const ecart = Math.abs(a.valeur - b.valeur);
  return ecart > 0 && ecart >= (ecartMin ?? (Math.max(Math.abs(a.valeur), Math.abs(b.valeur)) * ecartPourcent) / 100);
}

export function enTexte({ unite, format }, valeur) {
  if (format === 'annee') return String(valeur);
  if (format === 'departement') return String(valeur).padStart(2, '0');
  return `${valeur.toLocaleString('fr-FR')} ${unite}`.trim();
}

// Une paire de la série, avec des éléments qui n'ont pas encore servi dans la partie. Le deuxième
// est pris parmi les plus proches du premier, sinon la question serait trop facile.
const VOISINS = 6;

export function tirerPaire(serie, utilises = new Set()) {
  const libres = melanger(serie.elements.filter(({ nom: element }) => !utilises.has(element)));
  for (const a of libres) {
    const voisins = libres.filter((b) => assezLoin(serie, a, b))
      .sort((b, c) => Math.abs(b.valeur - a.valeur) - Math.abs(c.valeur - a.valeur)).slice(0, VOISINS);
    if (voisins.length) return [a, melanger(voisins)[0]];
  }
  return null;
}

function questionDeSerie(serie, utilises) {
  const paire = tirerPaire(serie, utilises);
  if (!paire) return null;
  const [a, b] = paire;
  utilises.add(a.nom).add(b.nom);
  return {
    id: `${serie.id}:${a.nom}:${b.nom}`, type: 'valeurs', titre: serie.titre, choix: [serie.plus, serie.moins],
    a: { nom: a.nom, valeur: enTexte(serie, a.valeur) }, b: { nom: b.nom }, valeurB: enTexte(serie, b.valeur), bonne: b.valeur > a.valeur ? 0 : 1,
  };
}

// Les séries tournent : jamais deux fois la même de suite.
export function tirerValeurs(nombre, series = banquePlusOuMoins()) {
  const ordre = melanger(series);
  const utilises = new Set();
  const questions = [];
  for (let i = 0; questions.length < nombre && i < nombre * series.length; i++) {
    const question = questionDeSerie(ordre[i % ordre.length], utilises);
    if (question) questions.push(question);
  }
  return questions;
}

const enQuestion = ({ exacte, ...equation }) => ({ ...equation, titre: 'Exact ou faux ?', choix: ['Exact', 'Faux'], bonne: exacte ? 0 : 1 });

// Le mélange : une question sur deux de chaque sorte, dans un ordre imprévisible.
export function tirerQuestions({ longueur, variante, niveaux }) {
  const nombreEquations = { valeurs: 0, equations: longueur, melange: Math.floor(longueur / 2) }[variante];
  const equations = tirerEquations(nombreEquations, niveaux).map(enQuestion);
  const valeurs = tirerValeurs(longueur - nombreEquations);
  const ordre = melanger([...equations.map(() => 'equation'), ...valeurs.map(() => 'valeurs')]);
  return ordre.map((type) => (type === 'equation' ? equations.shift() : valeurs.shift()));
}

// ---------- Points ----------

// La courbe du quiz, une fois la question lue : 1 000 points tout de suite, presque rien à la fin.
// Une série de bonnes réponses ajoute 10 % par réponse, jusqu'à 50 % : elle récompense ceux qui
// réfléchissent, pas ceux qui touchent un bouton au hasard.
export function pointsDe(tempsMs, dureeQuestionMs, serie) {
  const base = calculerPoints(tempsMs - TEMPS_DE_LECTURE_MS, dureeQuestionMs - TEMPS_DE_LECTURE_MS);
  return Math.round((base * (100 + bonusDe(serie))) / 100);
}

export const bonusDe = (serie) => Math.min(50, 10 * Math.max(0, serie - 1));

function calculer({ etatMode: { attendus, reponses, series, dureeQuestionMs } }, { bonne }) {
  return Object.fromEntries(attendus.map((joueurId) => {
    const reponse = reponses[joueurId];
    const juste = reponse?.valeur === bonne;
    series[joueurId] = juste ? (series[joueurId] ?? 0) + 1 : 0;
    const serie = series[joueurId];
    return [joueurId, { points: juste ? pointsDe(reponse.tempsMs, dureeQuestionMs, serie) : 0, juste, serie, bonus: bonusDe(serie) }];
  }));
}

const quiAChoisi = (reponses, choix) => Object.keys(reponses).filter((joueurId) => reponses[joueurId].valeur === choix);

export const {
  demarrerPartie, enregistrerReponse, verifierFinAnticipee, suivant, echeance, avancer, decalerHeures, vueTv, vueJoueur,
} = creerModeQuestions({
  id,
  options: { lire },
  dureeRevelationMs: DUREE_REVELATION_MS,
  tirer: (salle) => tirerQuestions(lire(salle)),
  lireReponse: (contenu) => ([0, 1].includes(contenu?.choix) ? contenu.choix : null),
  calculer,
  // Jamais la bonne réponse ni la valeur cachée : elles n'arrivent qu'à la révélation.
  vueQuestion: ({ type, titre, choix, a, b, texte }) => ({ type, titre, choix, ...(type === 'valeurs' ? { a, b } : { texte }) }),
  vueSolution: ({ type, bonne, valeurB, resultat }) => ({ bonne, ...(type === 'valeurs' ? { valeurB } : { resultat }) }),
  vueTvEnPlus: ({ etatMode: { gains, reponses, series } }) => ({
    camps: [quiAChoisi(reponses, 0), quiAChoisi(reponses, 1)],
    justes: Object.keys(gains).filter((joueurId) => gains[joueurId].juste),
    series: { ...series },
  }),
});
