// L'aventure : les statistiques de la soirée et les titres de la cérémonie finale.
// Logique pure, commune à tous les modes : rien ici ne lit etatMode.

import { debloquerAccessoires } from './accessoires.js';

// Ce que la cérémonie retiendra de la partie qui finit : meilleure remontée au classement
// global et plus gros gain. avant : { id: points globaux avant la partie }.
export function noterStatistiques(salle, avant) {
  const rang = (points, id) => 1 + Object.keys(avant).filter((autre) => points(autre) > points(id)).length;
  const apres = Object.fromEntries(salle.joueurs.map((joueur) => [joueur.id, joueur.pointsGlobaux]));
  const premiere = Object.values(avant).every((points) => points === 0);
  for (const joueur of salle.joueurs) {
    joueur.stats ??= { remontee: 0, plusGrosGain: 0, parties: 0, sansMedaille: 0 };
    const gain = joueur.pointsGlobaux - avant[joueur.id];
    joueur.stats.parties++;
    if (!salle.medaillesPartie[joueur.id]) joueur.stats.sansMedaille++;
    joueur.stats.plusGrosGain = Math.max(joueur.stats.plusGrosGain, gain);
    if (!premiere) {
      const montee = rang((id) => avant[id], joueur.id) - rang((id) => apres[id], joueur.id);
      joueur.stats.remontee = Math.max(joueur.stats.remontee, montee);
    }
  }
  debloquerAccessoires(salle.joueurs);
}

// Chaque titre va au meilleur joueur encore sans titre, si sa valeur est positive.
const TITRES = [
  { titre: 'La fusée', raison: 'La plus belle remontée', valeur: (j) => j.stats?.remontee ?? 0 },
  { titre: 'Main en or', raison: 'Le plus de médailles d\'or', valeur: (j) => j.medailles.or },
  { titre: 'Le gros coup', raison: 'Le plus de points en une partie', valeur: (j) => j.stats?.plusGrosGain ?? 0 },
  { titre: 'Toujours à deux doigts', raison: 'Le plus de médailles d\'argent', valeur: (j) => j.medailles.argent },
  { titre: 'La marche du bas', raison: 'Le plus de médailles de bronze', valeur: (j) => j.medailles.bronze },
  { titre: 'Âme de sportif', raison: 'Le plus de parties sans médaille', valeur: (j) => j.stats?.sansMedaille ?? 0 },
];

// Personne ne repart sans titre.
const TITRES_DE_SECOURS = [
  'Force tranquille', 'Mascotte officielle', 'Touriste de luxe', 'Public en or', 'Arme secrète',
  'Esprit libre', 'Grand stratège discret', 'Bonne humeur', 'Gardien du canapé', 'Légende locale',
];

// { id: { titre, raison } }
export function attribuerTitres(joueurs) {
  const titres = {};
  for (const { titre, raison, valeur } of TITRES) {
    const meilleur = joueurs
      .filter((joueur) => !titres[joueur.id] && valeur(joueur) > 0)
      .sort((a, b) => valeur(b) - valeur(a))[0];
    if (meilleur) titres[meilleur.id] = { titre, raison };
  }
  joueurs.filter((joueur) => !titres[joueur.id]).forEach((joueur, index) => {
    titres[joueur.id] = { titre: TITRES_DE_SECOURS[index % TITRES_DE_SECOURS.length], raison: 'Prix spécial de Barnabé' };
  });
  return titres;
}
