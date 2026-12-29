// Mode Le sondage (docs/modes/jeux-rapides.md) : retrouver les réponses les plus données.
import { cleReponse } from './commun.js';
import { creerModeQuestions, lecteurDeBanque } from './manches.js';

export const id = 'sondage';
export const nom = 'Le sondage';
export const regleCourte = 'Trouve les réponses les plus courantes. Être original ne sert à rien, pour une fois.';
export const joueursMin = 2;

export const banqueSondage = lecteurDeBanque('sondage.json');
export const NB_ESSAIS = 3;
const LONGUEUR_MAX = 40;
// Selon la place de la réponse au classement du sondage.
export const POINTS_PAR_PLACE = [500, 400, 300, 250, 200, 150, 100, 100];

// La place (0 = la plus donnée) d'une réponse dans le sondage, ou -1.
export function placeDe(question, texte) {
  const cle = cleReponse(texte);
  return question.reponses.findIndex(({ reponse, variantes = [] }) => [reponse, ...variantes].some((forme) => cleReponse(forme) === cle));
}

function lireReponse(contenu) {
  const textes = contenu?.essais;
  if (!Array.isArray(textes) || textes.length > NB_ESSAIS || !textes.every((texte) => typeof texte === 'string' && texte.length <= LONGUEUR_MAX)) return null;
  const propres = textes.map((texte) => texte.trim()).filter((texte) => cleReponse(texte) !== '');
  return propres.length ? propres : null;
}

// Deux essais qui tombent sur la même réponse ne comptent qu'une fois.
function calculer({ etatMode: { attendus, reponses } }, question) {
  return Object.fromEntries(attendus.map((joueurId) => {
    const essais = (reponses[joueurId]?.valeur ?? []).map((texte) => ({ texte, place: placeDe(question, texte) }));
    const places = [...new Set(essais.map((essai) => essai.place).filter((place) => place >= 0))];
    return [joueurId, { points: places.reduce((total, place) => total + POINTS_PAR_PLACE[place], 0), essais, places }];
  }));
}

export const {
  demarrerPartie, enregistrerReponse, verifierFinAnticipee, suivant, echeance, avancer, decalerHeures, vueTv, vueJoueur,
  reglagesParDefaut, validerReglages, vueReglages,
} = creerModeQuestions({
  id,
  choix: { longueurs: [4, 6, 10], unite: ['question', 'questions'], temps: [30, 40, 60] },
  dureeRevelationMs: 15000,
  banque: banqueSondage,
  lireReponse,
  calculer,
  vueQuestion: ({ texte, reponses }) => ({ texte, nombre: reponses.length }),
  vueSolution: ({ reponses }, { etatMode: { gains } }) => ({
    reponses: reponses.map(({ reponse }, place) => ({
      reponse, points: POINTS_PAR_PLACE[place], trouvePar: Object.keys(gains).filter((joueurId) => gains[joueurId].places.includes(place)),
    })),
  }),
});
