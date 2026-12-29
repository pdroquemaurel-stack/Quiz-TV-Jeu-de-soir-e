// Mode Dans l'ordre (docs/modes/jeux-rapides.md) : ranger quatre éléments du bon côté.
import { melanger } from './commun.js';
import { creerModeQuestions, lecteurDeBanque } from './manches.js';

export const id = 'dans-l-ordre';
export const nom = 'Dans l\'ordre';
export const regleCourte = 'Quatre choses à ranger. Même la bibliothèque du salon n\'en demande pas tant.';
export const joueursMin = 2;

export const banqueDansLOrdre = lecteurDeBanque('dans-l-ordre.json');
export const POINTS_BIEN_PLACE = 200;
const BONUS_PARFAIT_MAX = 400;

// ordre : les places d'origine (0 à 3) dans l'ordre choisi par le joueur.
export function pointsDeLOrdre(ordre, tempsMs, dureeMs) {
  const bienPlaces = ordre.filter((element, place) => element === place).length;
  const bonus = bienPlaces === ordre.length ? Math.round(BONUS_PARFAIT_MAX * (1 - Math.min(1, tempsMs / dureeMs) / 2)) : 0;
  return { bienPlaces, points: bienPlaces * POINTS_BIEN_PLACE + bonus };
}

// Mélange jamais déjà dans le bon ordre.
function melangerElements({ elements }) {
  const places = elements.map((_, i) => i);
  let ordre = melanger(places);
  if (ordre.every((element, place) => element === place)) ordre = [...places.slice(1), places[0]];
  return ordre;
}

// Le joueur envoie les positions affichées, dans l'ordre où il les range : le vrai rang des
// éléments ne quitte pas le serveur avant la révélation.
function lireReponse(contenu, { elements }, affiches) {
  const ordre = contenu?.ordre;
  if (!Array.isArray(ordre) || ordre.length !== elements.length) return null;
  if ([...ordre].sort((a, b) => a - b).some((valeur, i) => valeur !== i)) return null;
  return ordre.map((position) => affiches[position]);
}

function calculer({ etatMode: { attendus, reponses, dureeQuestionMs } }) {
  return Object.fromEntries(attendus.map((joueurId) => {
    const reponse = reponses[joueurId];
    return [joueurId, reponse ? pointsDeLOrdre(reponse.valeur, reponse.tempsMs, dureeQuestionMs) : { points: 0, bienPlaces: 0 }];
  }));
}

export const {
  demarrerPartie, enregistrerReponse, verifierFinAnticipee, suivant, echeance, avancer, decalerHeures, vueTv, vueReglages,
  reglagesParDefaut, validerReglages, vueJoueur: vueJoueurComplete,
} = creerModeQuestions({
  id,
  choix: { longueurs: [5, 8, 12], unite: ['question', 'questions'], temps: [20, 30, 45] },
  dureeRevelationMs: 10000,
  banque: banqueDansLOrdre,
  preparer: melangerElements,
  lireReponse,
  calculer,
  vueQuestion: ({ texte, elements }, affiches) => ({ texte, elements: affiches.map((i) => elements[i].nom) }),
  vueSolution: ({ elements }) => ({ solution: elements }),
});

// La réponse enregistrée donnerait les vrais rangs avant l'heure : elle ne repart pas au téléphone.
export function vueJoueur(salle, joueur) {
  const vue = vueJoueurComplete(salle, joueur);
  if (vue.ecran === 'envoye') delete vue.reponse;
  return vue;
}
