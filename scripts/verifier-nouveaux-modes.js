// Vérifie le contenu des modes ajoutés en décembre 2026, tous dans le même script :
//   node scripts/verifier-nouveaux-modes.js
import { readFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
import { cleReponse } from '../server/modes/commun.js';

const texte = (max, options = {}) => (valeur) => {
  if (typeof valeur !== 'string' || valeur.trim() === '') return 'vide ou absent';
  if (valeur !== valeur.trim()) return 'espaces au bord';
  if (valeur.length > max) return `plus de ${max} caractères`;
  if (options.question && !valeur.endsWith('?')) return 'doit finir par « ? »';
  return null;
};
const niveau = (valeur) => ([1, 2, 3].includes(valeur) ? null : 'doit être 1, 2 ou 3');

const texteListe = (nombre, max) => (valeur) => {
  if (!Array.isArray(valeur) || valeur.length !== nombre) return `: ${nombre} textes attendus`;
  return valeur.map(texte(max)).find(Boolean) ?? null;
};

// Le sondage : 5 à 8 réponses, sans forme commune à deux d'entre elles.
function reponsesSondage(valeur) {
  if (!Array.isArray(valeur) || valeur.length < 5 || valeur.length > 8) return ': 5 à 8 réponses attendues';
  const cles = valeur.flatMap(({ reponse, variantes }) => [...new Set([reponse, ...variantes].map(cleReponse))]);
  const double = cles.find((cle, i) => cles.indexOf(cle) !== i);
  if (double) return `: « ${double} » dans deux réponses`;
  return valeur.map(({ reponse }) => texte(45)(reponse)).find(Boolean) ?? null;
}

// Dans l'ordre : quatre éléments, déjà rangés, avec la valeur montrée à la révélation.
function elements(valeur) {
  if (!Array.isArray(valeur) || valeur.length !== 4) return ': 4 éléments attendus';
  if (new Set(valeur.map(({ nom }) => nom)).size !== 4) return ': élément en double';
  return valeur.map(({ nom, valeur: detail }) => texte(46)(nom) ?? texte(24)(detail)).find(Boolean) ?? null;
}

// Le mot interdit ne se cache pas dans la liste, et réciproquement.
function interdits(valeur, { mot }) {
  const probleme = texteListe(3, 18)(valeur);
  if (probleme) return probleme;
  return valeur.some((interdit) => cleReponse(interdit) === cleReponse(mot)) ? 'contient le mot à deviner' : null;
}

// Pour chaque fichier : le préfixe des ids, le minimum d'entrées, le champ qui ne doit pas
// se répéter, et une fonction par champ qui renvoie un problème ou null.
export const CONTENUS = {
  'dessin.json': { prefixe: 'ds', minimum: 90, unique: 'mot', champs: { mot: texte(34), niveau } },
  'telephone-dessine.json': { prefixe: 'td', minimum: 90, unique: 'phrase', champs: { phrase: texte(70) } },
  'vrai-faux.json': {
    prefixe: 'vf', minimum: 90, unique: 'texte', champs: { texte: texte(90), vrai: (v) => (typeof v === 'boolean' ? null : 'doit être true ou false'), explication: texte(70) },
  },
  'sondage.json': { prefixe: 'so', minimum: 30, unique: 'texte', champs: { texte: texte(80), reponses: reponsesSondage } },
  'dans-l-ordre.json': { prefixe: 'do', minimum: 36, unique: 'elements', champs: { texte: texte(70), elements } },
  'mot-interdit.json': { prefixe: 'mi', minimum: 100, unique: 'mot', champs: { mot: texte(24), interdits } },
};

export function verifierContenu(liste, { prefixe, minimum, unique, champs }) {
  if (!Array.isArray(liste)) return ['le fichier doit contenir une liste'];
  const erreurs = [];
  const ids = new Set();
  const cles = new Set();
  const motifId = new RegExp(`^${prefixe}-[a-z0-9]+(-[a-z0-9]+)*$`);
  liste.forEach((entree, index) => {
    const nom = `entrée ${index + 1} (${entree?.id ?? 'sans id'})`;
    if (typeof entree !== 'object' || entree === null) {
      erreurs.push(`${nom} : ce n'est pas un objet`);
      return;
    }
    if (!motifId.test(entree.id)) erreurs.push(`${nom} : id doit être au format ${prefixe}-…`);
    if (ids.has(entree.id)) erreurs.push(`${nom} : id en double`);
    ids.add(entree.id);
    const enTrop = Object.keys(entree).filter((champ) => champ !== 'id' && !(champ in champs));
    if (enTrop.length) erreurs.push(`${nom} : champ(s) en trop : ${enTrop.join(', ')}`);
    for (const [champ, verifier] of Object.entries(champs)) {
      const probleme = verifier(entree[champ], entree);
      if (probleme) erreurs.push(`${nom} : ${champ} ${probleme}`);
    }
    const cle = cleReponse(JSON.stringify(entree[unique]) ?? '');
    if (cles.has(cle)) erreurs.push(`${nom} : ${unique} en double`);
    cles.add(cle);
  });
  if (liste.length < minimum) erreurs.push(`au moins ${minimum} entrées attendues (${liste.length})`);
  return erreurs;
}

export const lireContenu = (fichier) => JSON.parse(readFileSync(new URL(`../data/${fichier}`, import.meta.url), 'utf8'));

if (import.meta.url === pathToFileURL(process.argv[1]).href) {
  let total = 0;
  for (const [fichier, regles] of Object.entries(CONTENUS)) {
    const liste = lireContenu(fichier);
    const erreurs = verifierContenu(liste, regles);
    for (const erreur of erreurs) console.error(`${fichier}, ${erreur}`);
    if (erreurs.length === 0) console.log(`${fichier} : ${liste.length} entrées OK`);
    total += erreurs.length;
  }
  if (total) process.exit(1);
}
