// Les équations de « Plus ou moins », variante « Exact ou faux » : inventées par le serveur, sur
// trois niveaux. Une fausse équation l'est d'une erreur que l'on fait vraiment.
import { melanger } from './commun.js';

const entier = (min, max) => min + Math.floor(Math.random() * (max - min + 1));
const auSort = (liste) => liste[entier(0, liste.length - 1)];

// Retenue oubliée, chiffre voisin, chiffres inversés : les erreurs possibles sur tout nombre.
function erreursCourantes(resultat) {
  const chiffres = String(resultat);
  // 47 pour 74 se tente ; 92 pour 29 ne trompe personne.
  const inverse = chiffres.length === 2 && resultat % 10 > 0 ? [Number(chiffres[1] + chiffres[0])].filter((nombre) => Math.abs(nombre - resultat) <= 27) : [];
  return [resultat + 1, resultat - 1, resultat + 2, resultat - 2, resultat + 10, resultat - 10, ...inverse];
}

// Chaque fabrique rend { calcul, resultat, pieges } ; pieges : les erreurs propres à ce calcul.
const addition = (min, max) => () => {
  const [a, b] = [entier(min, max), entier(min, max)];
  return { calcul: `${a} + ${b}`, resultat: a + b, pieges: (a % 10) + (b % 10) > 9 ? [a + b - 10] : [] };
};

const soustraction = (min, max) => () => {
  const [b, a] = [entier(min, max), entier(min, max)].sort((x, y) => x - y);
  return { calcul: `${a + 1} − ${b}`, resultat: a + 1 - b, pieges: (a + 1) % 10 < b % 10 ? [a + 1 - b + 10] : [] };
};

// L'erreur type : la ligne d'à côté dans la table.
const produit = (minA, maxA, minB, maxB) => () => {
  const [a, b] = [entier(minA, maxA), entier(minB, maxB)];
  return { calcul: `${a} × ${b}`, resultat: a * b, pieges: [a * (b + 1), a * (b - 1), (a + 1) * b] };
};

const division = () => {
  const [a, b] = [entier(3, 12), entier(3, 9)];
  return { calcul: `${a * b} ÷ ${b}`, resultat: a, pieges: [a + 1, a - 1] };
};

// Le piège : calculer de gauche à droite.
const priorite = () => {
  const [a, b, c] = [entier(3, 20), entier(2, 9), entier(3, 9)];
  return { calcul: `${a} + ${b} × ${c}`, resultat: a + b * c, pieges: [(a + b) * c] };
};

const pourcentage = () => {
  const taux = auSort([5, 10, 15, 20, 25, 30, 40, 60, 75]);
  const base = auSort([40, 60, 80, 120, 160, 200, 240]);
  const resultat = (taux * base) / 100;
  return { calcul: `${taux} % de ${base}`, resultat, pieges: [resultat * 2, resultat / 2, resultat + base / 20].filter(Number.isInteger) };
};

const carre = () => {
  const a = entier(11, 19);
  return { calcul: `${a} × ${a}`, resultat: a * a, pieges: [100 + (a - 10) ** 2, a * a + 10, a * a - 10] };
};

export const FABRIQUES = {
  1: [addition(4, 30), soustraction(6, 40), produit(2, 9, 2, 9)],
  2: [addition(25, 95), soustraction(20, 120), produit(6, 9, 6, 12), division],
  3: [produit(12, 25, 3, 9), priorite, pourcentage, carre, soustraction(150, 600)],
};

// Un mauvais résultat : positif, entier, et différent du bon. Les pièges du calcul passent d'abord.
export function mauvaisResultat({ resultat, pieges }) {
  const possible = (nombre) => Number.isInteger(nombre) && nombre > 0 && nombre !== resultat;
  const propres = pieges.filter(possible);
  return auSort(propres.length && Math.random() < 0.6 ? propres : erreursCourantes(resultat).filter(possible));
}

export function creerEquation(niveau, exacte) {
  const operation = auSort(FABRIQUES[niveau])();
  const affiche = exacte ? operation.resultat : mauvaisResultat(operation);
  return {
    id: `eq-${operation.calcul}=${affiche}`, type: 'equation', niveau, texte: `${operation.calcul} = ${affiche}`, exacte, resultat: String(operation.resultat),
  };
}

// Autant d'exactes que de fausses (à une près), sans deux fois le même calcul, du plus facile au plus dur.
export function tirerEquations(nombre, niveaux) {
  const exactes = melanger(Array.from({ length: nombre }, (_, i) => i % 2 === 0));
  const deja = new Set();
  return exactes.map((exacte, i) => {
    const niveau = niveaux[Math.floor((i * niveaux.length) / nombre)];
    let equation;
    do equation = creerEquation(niveau, exacte); while (deja.has(equation.texte.split(' = ')[0]));
    deja.add(equation.texte.split(' = ')[0]);
    return equation;
  });
}
