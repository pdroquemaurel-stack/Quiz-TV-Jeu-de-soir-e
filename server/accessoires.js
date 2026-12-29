// Les accessoires des animaux : gagnés pendant la soirée, à la fin de chaque partie.
// Le premier gagné est porté tout de suite ; ensuite, chacun choisit sur son téléphone.
// Leurs dessins sont dans public/commun/animaux.js.

const medaillesDe = ({ medailles }) => medailles.or + medailles.argent + medailles.bronze;

export const ACCESSOIRES = [
  { id: 'noeud', gagne: (j) => (j.stats?.parties ?? 0) >= 1 },
  { id: 'casquette', gagne: (j) => j.medailles.bronze >= 1 },
  { id: 'fleur', gagne: (j) => j.medailles.argent >= 1 },
  { id: 'couronne', gagne: (j) => j.medailles.or >= 1 },
  { id: 'bandeau', gagne: (j) => (j.stats?.remontee ?? 0) >= 2 },
  { id: 'bonnet', gagne: (j) => (j.stats?.sansMedaille ?? 0) >= 3 },
  { id: 'lunettes', gagne: (j) => medaillesDe(j) >= 3 },
  { id: 'moustache', gagne: (j) => (j.stats?.parties ?? 0) >= 5 },
  { id: 'chapeau', gagne: (j) => j.medailles.or >= 3 },
];

// Fin de partie : le plus rare des nouveaux accessoires est mis en avant et porté.
export function debloquerAccessoires(joueurs) {
  for (const joueur of joueurs) {
    joueur.accessoires ??= [];
    const nouveaux = ACCESSOIRES.filter(({ id, gagne }) => !joueur.accessoires.includes(id) && gagne(joueur));
    joueur.accessoires.push(...nouveaux.map(({ id }) => id));
    joueur.nouvelAccessoire = nouveaux.at(-1)?.id ?? null;
    if (joueur.nouvelAccessoire && !joueur.accessoireChoisi) joueur.accessoire = joueur.nouvelAccessoire;
  }
}

// Choix du joueur, hors partie : un accessoire gagné, ou null pour tout enlever.
export function porterAccessoire(salle, joueur, id) {
  if (salle.etat === 'partie') return false;
  if (id !== null && !joueur.accessoires?.includes(id)) return false;
  joueur.accessoire = id;
  joueur.accessoireChoisi = true;
  return true;
}

// { numéro d'animal: accessoire porté } : de quoi habiller toutes les têtes d'un écran.
export function tenues(salle) {
  return Object.fromEntries(salle.joueurs
    .filter((joueur) => joueur.accessoire && !joueur.exclu)
    .map((joueur) => [joueur.couleur, joueur.accessoire]));
}
