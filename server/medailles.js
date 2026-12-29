// Points de fin de jeu, médailles et points globaux, communs à tous les modes.

import { noterStatistiques } from './aventure.js';
import { joueursPresents } from './presents.js';

// Points globaux selon le rang dans le jeu : chaque place rapporte moins que la précédente.
export const BAREME = [15, 12, 10, 8, 6, 5, 4, 3, 2, 1];
const MEDAILLE_DU_RANG = { 1: 'or', 2: 'argent', 3: 'bronze' };

// Classement « olympique » : les ex æquo partagent le rang et le suivant est sauté (1, 1, 3).
// Un score de 0 n'est pas classé. Entrée : [{ id, score }]. Sortie : { id: rang }.
export function rangsDuJeu(joueurs) {
  return Object.fromEntries(joueurs.filter((joueur) => joueur.score > 0).map((joueur) => [
    joueur.id, 1 + joueurs.filter((autre) => autre.score > joueur.score).length,
  ]));
}

export const pointsDuRang = (rang) => BAREME[Math.min(rang, BAREME.length) - 1];

// { id: 'or' | 'argent' | 'bronze' } pour les trois premiers rangs.
export function attribuerMedailles(joueurs) {
  return Object.fromEntries(Object.entries(rangsDuJeu(joueurs))
    .filter(([, rang]) => MEDAILLE_DU_RANG[rang])
    .map(([id, rang]) => [id, MEDAILLE_DU_RANG[rang]]));
}

// Le vainqueur d'une aventure : une fois tous les jeux joués, le seul joueur en tête. Sinon null.
export function trouverGrandGagnant(joueurs, numeroPartie, jeux) {
  const enTete = joueursEnTete(joueurs);
  return numeroPartie >= jeux && enTete.length === 1 ? enTete[0].id : null;
}

// Plusieurs joueurs à égalité en tête après le dernier jeu : on en joue un de plus.
export function estDepartage(joueurs, numeroPartie, jeux) {
  return numeroPartie >= jeux && joueursEnTete(joueurs).length > 1;
}

function joueursEnTete(joueurs) {
  const maximum = Math.max(0, ...joueurs.map((joueur) => joueur.pointsGlobaux));
  if (maximum === 0) return [];
  return joueurs.filter((joueur) => joueur.pointsGlobaux === maximum);
}

// Tableau des points globaux, trié, avec les ex æquo au même rang.
// Le tri est stable : à égalité, l'ordre d'arrivée est conservé.
export function classementGlobal(joueurs) {
  const maximum = Math.max(0, ...joueurs.map((joueur) => joueur.pointsGlobaux));
  return [...joueurs]
    .sort((a, b) => b.pointsGlobaux - a.pointsGlobaux)
    .map((joueur) => ({
      id: joueur.id,
      pseudo: joueur.pseudo,
      couleur: joueur.couleur,
      connecte: joueur.connecte,
      pointsGlobaux: joueur.pointsGlobaux,
      medailles: joueur.medailles,
      rang: 1 + joueurs.filter((autre) => autre.pointsGlobaux > joueur.pointsGlobaux).length,
      ecartAuLeader: maximum - joueur.pointsGlobaux,
    }));
}

// Fin d'une partie, quel que soit le mode : podium, médailles et points globaux.
export function passerAuPodium(salle) {
  salle.etat = 'podium';
  // Les joueurs exclus pendant la partie quittent la salle pour de bon.
  salle.joueurs = joueursPresents(salle);
  salle.debutPodiumA = Date.now();
  const rangs = rangsDuJeu(salle.joueurs);
  salle.medaillesPartie = attribuerMedailles(salle.joueurs);
  salle.gainsPartie = {};
  const avant = Object.fromEntries(salle.joueurs.map((joueur) => [joueur.id, joueur.pointsGlobaux]));
  for (const joueur of salle.joueurs) {
    joueur.pointsAvant = joueur.pointsGlobaux;
    if (rangs[joueur.id]) {
      salle.gainsPartie[joueur.id] = pointsDuRang(rangs[joueur.id]);
      joueur.pointsGlobaux += salle.gainsPartie[joueur.id];
    }
    const medaille = salle.medaillesPartie[joueur.id];
    if (medaille) joueur.medailles[medaille]++;
  }
  noterStatistiques(salle, avant);
}
