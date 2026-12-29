// En aventure, l'hôte choisit une durée de jeu : elle fixe les réglages de longueur de chaque mode.
// Les autres réglages (thèmes, niveaux, format) restent les siens.

import { modes } from './modes/index.js';

export const DUREES = ['courte', 'moyenne', 'longue'];

// Les modes dont la longueur ne se résume pas à « la plus courte, moyenne ou longue des options ».
// Une valeur par durée. Un temps propre à un autre format est laissé tel quel.
const PARTICULIERS = {
  'blind-test': () => [{ chansons: 5, tours: 1 }, { chansons: 10, tours: 1 }, { chansons: 15, tours: 2 }],
  // Un passage par joueur prend déjà dix minutes à dix : le deuxième est pour la longue.
  ...Object.fromEntries(['dessin', 'deux-verites', 'mot-interdit'].map((id) => [id, () => [{ longueur: 1 }, { longueur: 1 }, { longueur: 2 }]])),
  'village-endormi': () => [{ debat: 60 }, { debat: 90 }, { debat: 150 }],
  chapeau: () => [{ manches: 2 }, { manches: 3 }, { manches: 3 }],
  'qui-suis-je': ({ format }) => [90, 90, 120].map((temps, i) => ({ longueur: i + 1, ...(format === 'max' && { temps }) })),
  'wiki-course': ({ format }) => [[1, 180], [3, 180], [3, 300]]
    .map(([longueur, temps]) => ({ longueur, ...(format === 'libre' && { temps }) })),
};

function changements(mode, vue, rang) {
  if (PARTICULIERS[mode.id]) return PARTICULIERS[mode.id](vue.valeurs)[rang];
  const longueurs = vue.options?.longueurs;
  return longueurs && { longueur: longueurs[Math.round(((longueurs.length - 1) * rang) / 2)].id };
}

export function appliquerDuree(salle) {
  const rang = DUREES.indexOf(salle.format.duree);
  for (const mode of Object.values(modes)) {
    const vue = mode.vueReglages?.(salle);
    const nouveaux = vue && changements(mode, vue, rang);
    if (!nouveaux) continue;
    const reglages = mode.validerReglages({ ...vue.valeurs, ...nouveaux });
    if (reglages) salle.reglagesMode[mode.id] = reglages;
  }
}
