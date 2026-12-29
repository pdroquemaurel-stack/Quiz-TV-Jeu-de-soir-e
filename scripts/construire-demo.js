// Écrans de la répétition générale (/tv?demo et /joueur?demo) : les robots jouent chaque mode à
// 10 joueurs, et on garde l'état le plus rempli de chaque écran.
//   node scripts/construire-demo.js      → public/commun/demo-etats.json
// À relancer après l'ajout d'un mode ou un changement de ses vues.

import { writeFileSync } from 'node:fs';
import { LIBELLES_CATEGORIE } from '../server/modes/quiz.js';
import { modes } from '../server/modes/index.js';
import { jouerPartie } from './robots.js';

const GRAINES = [1, 2, 3];
// Les modes dont un réglage change les écrans : une série d'écrans par réglage.
const VARIANTES = {
  quiz: [['', { categories: Object.keys(LIBELLES_CATEGORIE).filter((c) => c !== 'images') }], ['images', { categories: ['images'] }]],
  'blind-test': [['', {}], ['mix', { format: 'mix' }]],
  'wiki-course': [['', {}], ['manches', { format: 'manches' }]],
};

// La rafale et Plus ou moins changent d'écran à chaque type de défi : un écran par type.
const parType = (cle, vue) => {
  // Le village endormi a un écran de jour pour plusieurs moments.
  const { moment, evenement } = vue.etatMode ?? {};
  if (moment) return `${cle} (${evenement?.type ?? moment})`;
  const type = vue.etatMode?.type ?? vue.type;
  return /^(rafale|plus-ou-moins)-/.test(cle) && type ? `${cle} (${type})` : cle;
};

const etats = { tv: {}, joueur: {} };

function garder(ecran, cle, vue) {
  const poids = JSON.stringify(vue).length;
  const actuel = etats[ecran][cle];
  if (!actuel || poids > actuel.poids) etats[ecran][cle] = { poids, vue };
}

const afficher = console.log;
console.log = () => {};
for (const [id, mode] of Object.entries(modes)) {
  for (const [variante, changement] of VARIANTES[id] ?? [['', {}]]) {
    const valeurs = mode.vueReglages?.({ mode: id, reglagesMode: {}, questionsVues: [] })?.valeurs;
    const options = valeurs ? mode.validerReglages({ ...valeurs, ...changement }) : null;
    for (const graine of GRAINES) {
      await jouerPartie(id, 10, graine, {
        turbulences: false,
        options,
        capturer: (ecran, cle, vue) => {
          delete vue.cle;
          delete vue.jetonTv;
          garder(ecran, variante ? `${cle} (${variante})` : parType(cle, vue), vue);
        },
      });
    }
  }
}

const simplifier = (liste) => Object.fromEntries(Object.entries(liste).map(([cle, { vue }]) => [cle, vue]));
writeFileSync(
  new URL('../public/commun/demo-etats.json', import.meta.url),
  JSON.stringify({ tv: simplifier(etats.tv), joueur: simplifier(etats.joueur) }),
);
afficher(`${Object.keys(etats.tv).length} écrans de TV, ${Object.keys(etats.joueur).length} écrans de téléphone.`);
