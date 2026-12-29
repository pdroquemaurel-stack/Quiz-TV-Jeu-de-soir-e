// Les défis de la Rafale (docs/modes/rafale.md). Chaque type fabrique un défi et juge une réponse.
//   creer()          → { …ce que tout le monde peut voir, secret: { …ce que seul le serveur sait } }
//   observer         → durée d'observation avant de jouer, en ms (0 : on joue tout de suite)
//   juger(defi, contenu, tempsMs) → la mesure à classer (la plus petite gagne), null si c'est raté,
//                      undefined si le contenu n'a pas de sens (il est alors ignoré)
import { melanger } from './commun.js';

const entier = (min, max) => min + Math.floor(Math.random() * (max - min + 1));
const auHasard = (liste) => liste[entier(0, liste.length - 1)];

// Une bonne réponse, au temps ; une mauvaise ferme le défi.
const auTemps = (defi, contenu, tempsMs) => {
  if (!Number.isInteger(contenu.reponse)) return undefined;
  return contenu.reponse === defi.secret.reponse ? tempsMs : null;
};

// Trois faux nombres proches du bon, et le bon, mélangés.
function choixAutourDe(nombre) {
  const choix = new Set([nombre]);
  while (choix.size < 4) choix.add(Math.max(0, nombre + auHasard([-10, -3, -2, -1, 1, 2, 3, 10])));
  return melanger([...choix]);
}

const CALCULS = [
  (a = entier(3, 9), b = entier(3, 9)) => ({ texte: `${a} × ${b}`, resultat: a * b }),
  (a = entier(15, 60), b = entier(15, 60)) => ({ texte: `${a} + ${b}`, resultat: a + b }),
  (a = entier(40, 95), b = entier(12, 38)) => ({ texte: `${a} − ${b}`, resultat: a - b }),
];

const PAIRES_INTRUS = [['🐶', '🐺'], ['😀', '😃'], ['🍊', '🍑'], ['🐥', '🐤'], ['🌕', '🌝'], ['🍎', '🍅'], ['🐁', '🐀'], ['🧊', '📦'], ['🌲', '🌳'], ['🐸', '🐢']];
const FOULE = ['🐸', '🦊', '🐷', '🐼', '🐔'];
export const NOMS_COULEURS = ['Rouge', 'Bleu', 'Jaune', 'Vert'];

export const TYPES = {
  reflexe: {
    nom: 'Réflexe',
    consigne: 'Attends le vert. Puis touche.',
    observer: () => entier(1500, 5000),
    creer: () => ({ secret: {} }),
    juger: (_, contenu, tempsMs) => (contenu.appui === true ? tempsMs : undefined),
  },
  calcul: {
    nom: 'Calcul',
    consigne: 'De tête. Les doigts sont tolérés.',
    creer() {
      const { texte, resultat } = auHasard(CALCULS)();
      return { texte, choix: choixAutourDe(resultat), secret: { reponse: resultat } };
    },
    juger: auTemps,
  },
  intrus: {
    nom: 'L\'intrus',
    consigne: 'Un seul est différent. Touche-le.',
    creer() {
      const [commun, intrus] = melanger(auHasard(PAIRES_INTRUS));
      const place = entier(0, 24);
      return { grille: Array.from({ length: 25 }, (_, i) => (i === place ? intrus : commun)), secret: { reponse: place } };
    },
    juger: auTemps,
  },
  memoire: {
    nom: 'Mémoire',
    consigne: 'Retiens les couleurs de la TV, dans l\'ordre.',
    observer: () => 4000,
    creer: () => ({ secret: { sequence: Array.from({ length: 5 }, () => entier(0, 3)) } }),
    juger(defi, contenu, tempsMs) {
      if (!Array.isArray(contenu.sequence) || contenu.sequence.length !== 5) return undefined;
      return contenu.sequence.every((couleur, i) => couleur === defi.secret.sequence[i]) ? tempsMs : null;
    },
  },
  chrono: {
    nom: 'Chrono mental',
    consigne: 'Sans montre. Touche au bon moment.',
    // Le temps affiché donnerait la réponse : ni chrono ni barre pour ce défi.
    sansChrono: true,
    duree: (defi) => defi.cible * 1000 + 4000,
    creer: () => ({ cible: entier(4, 8), secret: {} }),
    juger: (defi, contenu, tempsMs) => (contenu.appui === true ? Math.abs(tempsMs - defi.cible * 1000) : undefined),
  },
  foule: {
    nom: 'Dans la foule',
    consigne: 'Compte-les sur la TV. Vite.',
    observer: () => 4500,
    creer() {
      const [cible, ...autres] = melanger(FOULE);
      const nombre = entier(5, 11);
      const foule = melanger([...Array(nombre).fill(cible), ...Array.from({ length: 28 - nombre }, () => auHasard(autres))]);
      const premier = nombre - entier(0, 3);
      return { cible, choix: [0, 1, 2, 3].map((i) => premier + i), secret: { reponse: nombre, foule } };
    },
    juger: auTemps,
  },
  couleur: {
    nom: 'L\'encre',
    consigne: 'Touche la couleur de l\'encre. Pas le mot.',
    creer() {
      const encre = entier(0, 3);
      return { mot: auHasard(NOMS_COULEURS.filter((_, i) => i !== encre)), encre, secret: { reponse: encre } };
    },
    juger: auTemps,
  },
  suite: {
    nom: 'De 1 à 9',
    consigne: 'Touche les chiffres dans l\'ordre.',
    creer: () => ({ cases: melanger([1, 2, 3, 4, 5, 6, 7, 8, 9]), secret: {} }),
    juger(defi, contenu, tempsMs) {
      if (!Array.isArray(contenu.ordre) || contenu.ordre.length !== 9) return undefined;
      return contenu.ordre.every((place, i) => defi.cases[place] === i + 1) ? tempsMs : null;
    },
  },
};

// Tous les types une fois avant d'en revoir un, jamais deux fois le même de suite.
export function tirerDefis(nombre) {
  const types = [];
  while (types.length < nombre) {
    let paquet = melanger(Object.keys(TYPES));
    if (paquet[0] === types.at(-1)) paquet = [...paquet.slice(1), paquet[0]];
    types.push(...paquet);
  }
  return types.slice(0, nombre).map((type) => ({ type, ...TYPES[type].creer() }));
}
