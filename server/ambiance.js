// L'ambiance de la soirée, réglée par l'hôte : Barnabé, sa voix, la musique et les sons de la TV.

const VALEURS = {
  animateur: ['bavard', 'discret', 'muet'],
  voix: [true, false],
  // 0 : coupé, 1 : doux, 2 : normal, 3 : fort.
  musique: [0, 1, 2, 3],
  sons: [0, 1, 2, 3],
};

// La voix est un pari (elle dépend du navigateur de la TV) : coupée par défaut.
export const ambianceParDefaut = () => ({ voix: false, musique: 2, sons: 2 });

// donnees : un ou plusieurs réglages. Tout est refusé si l'un d'eux est impossible.
export function reglerAmbiance(salle, donnees) {
  const reglages = Object.entries(donnees ?? {});
  if (!reglages.length) return false;
  if (!reglages.every(([nom, valeur]) => Object.hasOwn(VALEURS, nom) && VALEURS[nom].includes(valeur))) return false;
  for (const [nom, valeur] of reglages) {
    if (nom === 'animateur') salle.animateur = valeur;
    else salle.ambiance[nom] = valeur;
  }
  return true;
}
