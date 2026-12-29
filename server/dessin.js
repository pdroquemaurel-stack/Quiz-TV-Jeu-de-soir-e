// Dessins faits au doigt sur un téléphone : ce que le serveur accepte et garde.
// Utilisé par Dessine et devine et par Le téléphone dessiné. L'affichage est dans
// public/commun/dessin.js, le même sur la TV et sur les téléphones.
//
// Un dessin est une liste d'opérations, sur une feuille de 1000 × 750 :
//   { t: 'trait', c: couleur, e: épaisseur, p: [x, y, x, y…] }   (la gomme est la couleur 0)
//   { t: 'pot', c: couleur, x, y }
// Le téléphone envoie aussi « suite » (la fin du trait en cours), « annuler » et « effacer ».

export const LARGEUR = 1000;
export const HAUTEUR = 750;
export const NB_COULEURS = 16;
export const NB_EPAISSEURS = 5;
// Bornes larges pour un vrai dessin, mais qui empêchent d'inonder la TV.
const POINTS_MAX = 24000;
const OPERATIONS_MAX = 700;
const POINTS_PAR_ENVOI = 600;

export function creerDessin() {
  return { operations: [], points: 0 };
}

const entierEntre = (valeur, max) => Number.isInteger(valeur) && valeur >= 0 && valeur <= max;

function pointsValides(p) {
  if (!Array.isArray(p) || p.length < 2 || p.length % 2 !== 0 || p.length > POINTS_PAR_ENVOI * 2) return false;
  return p.every((valeur, i) => entierEntre(valeur, i % 2 === 0 ? LARGEUR : HAUTEUR));
}

// Applique une opération reçue d'un téléphone. Renvoie l'opération propre à transmettre, ou null.
export function appliquer(dessin, operation) {
  const { t, c, e, p, x, y } = operation ?? {};
  if (t === 'effacer') {
    Object.assign(dessin, creerDessin());
    return { t };
  }
  if (t === 'annuler') {
    const retiree = dessin.operations.pop();
    if (!retiree) return null;
    dessin.points -= (retiree.p?.length ?? 0) / 2;
    return { t };
  }
  if (t === 'suite') {
    const dernier = dessin.operations.at(-1);
    if (dernier?.t !== 'trait' || !pointsValides(p) || dessin.points + p.length / 2 > POINTS_MAX) return null;
    dernier.p.push(...p);
    dessin.points += p.length / 2;
    return { t, p };
  }
  if (dessin.operations.length >= OPERATIONS_MAX || !entierEntre(c, NB_COULEURS - 1)) return null;
  if (t === 'pot') {
    if (!entierEntre(x, LARGEUR) || !entierEntre(y, HAUTEUR)) return null;
    dessin.operations.push({ t, c, x, y });
    return { t, c, x, y };
  }
  if (t !== 'trait' || !entierEntre(e, NB_EPAISSEURS - 1) || !pointsValides(p)) return null;
  if (dessin.points + p.length / 2 > POINTS_MAX) return null;
  dessin.operations.push({ t, c, e, p: [...p] });
  dessin.points += p.length / 2;
  return { t, c, e, p };
}

// Une liste d'opérations envoyée d'un coup. Renvoie celles qui sont acceptées.
export function appliquerTout(dessin, operations) {
  if (!Array.isArray(operations) || operations.length > 60) return [];
  return operations.map((operation) => appliquer(dessin, operation)).filter(Boolean);
}
