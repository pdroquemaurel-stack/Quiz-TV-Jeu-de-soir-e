// Mode Vrai ou faux éclair (docs/modes/jeux-rapides.md) : des affirmations à la chaîne, et des
// points qui doublent puis triplent avec la série de bonnes réponses.
import { creerModeQuestions, lecteurDeBanque } from './manches.js';

export const id = 'vrai-faux';
export const nom = 'Vrai ou faux éclair';
export const regleCourte = 'Une affirmation, deux boutons. Une chance sur deux, et pourtant.';
export const joueursMin = 2;

export const banqueVraiFaux = lecteurDeBanque('vrai-faux.json');
const POINTS = 100;

// ×1 pour les deux premières bonnes réponses de suite, ×2 dès la troisième, ×3 dès la cinquième.
export function multiplicateur(serie) {
  if (serie >= 5) return 3;
  return serie >= 3 ? 2 : 1;
}

// Une bonne réponse prolonge la série ; une erreur ou un silence la casse.
function calculer({ etatMode: { attendus, reponses, series } }, { vrai }) {
  return Object.fromEntries(attendus.map((joueurId) => {
    const juste = reponses[joueurId]?.valeur === vrai;
    series[joueurId] = juste ? (series[joueurId] ?? 0) + 1 : 0;
    const serie = series[joueurId];
    return [joueurId, { points: juste ? POINTS * multiplicateur(serie) : 0, juste, serie }];
  }));
}

export const {
  demarrerPartie, enregistrerReponse, verifierFinAnticipee, suivant, echeance, avancer, decalerHeures, vueTv, vueJoueur,
  reglagesParDefaut, validerReglages, vueReglages,
} = creerModeQuestions({
  id,
  choix: { longueurs: [12, 20, 30], unite: ['affirmation', 'affirmations'], temps: [6, 8, 12] },
  dureeRevelationMs: 5000,
  banque: banqueVraiFaux,
  lireReponse: (contenu) => (typeof contenu?.vrai === 'boolean' ? contenu.vrai : null),
  calculer,
  vueQuestion: ({ texte }) => ({ texte }),
  vueSolution: ({ vrai, explication }) => ({ vrai, explication }),
  vueTvEnPlus: ({ etatMode: { gains, reponses, series } }) => ({
    ontVrai: Object.keys(reponses).filter((joueurId) => reponses[joueurId].valeur),
    ontFaux: Object.keys(reponses).filter((joueurId) => !reponses[joueurId].valeur),
    series: { ...series },
    justes: Object.keys(gains).filter((joueurId) => gains[joueurId].juste),
  }),
});
