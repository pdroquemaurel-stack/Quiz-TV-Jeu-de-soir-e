// Vérifie data/plus-ou-moins.json : node scripts/verifier-plus-ou-moins.js
import { readFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
import { assezLoin } from '../server/modes/plus-ou-moins.js';

const texte = (valeur, max) => typeof valeur === 'string' && valeur.trim() === valeur && valeur !== '' && valeur.length <= max;

function erreursDeSerie(serie) {
  const erreurs = [];
  const { id, titre, plus, moins, unite, format, ecartMin, ecartPourcent, source, elements } = serie;
  if (!/^pm-[a-z-]+$/.test(id)) erreurs.push('id doit être au format pm-…');
  for (const [champ, valeur, max] of [['titre', titre, 30], ['plus', plus, 18], ['moins', moins, 18], ['source', source, 160]]) {
    if (!texte(valeur, max)) erreurs.push(`${champ} : texte attendu, ${max} caractères au plus`);
  }
  if (typeof unite !== 'string') erreurs.push('unite : texte attendu, vide s\'il n\'y en a pas');
  if (![undefined, 'annee', 'departement'].includes(format)) erreurs.push('format inconnu');
  if (!((ecartMin > 0) !== (ecartPourcent > 0))) erreurs.push('ecartMin ou ecartPourcent, l\'un des deux');
  if (!Array.isArray(elements) || elements.length < 8) return [...erreurs, 'au moins 8 éléments attendus'];
  if (new Set(elements.map(({ nom }) => nom)).size !== elements.length) erreurs.push('élément en double');
  for (const element of elements) {
    if (!texte(element.nom, 44)) erreurs.push(`« ${element.nom} » : nom vide ou de plus de 44 caractères`);
    if (!Number.isFinite(element.valeur)) erreurs.push(`« ${element.nom} » : valeur doit être un nombre`);
    const comparables = elements.filter((autre) => assezLoin(serie, element, autre)).length;
    if (comparables < 4) erreurs.push(`« ${element.nom} » : trop peu d'éléments assez éloignés`);
  }
  return erreurs;
}

export function verifierSeries(series) {
  if (!Array.isArray(series)) return ['le fichier doit contenir une liste de séries'];
  const erreurs = series.flatMap((serie) => erreursDeSerie(serie).map((erreur) => `${serie.id} : ${erreur}`));
  if (new Set(series.map(({ id }) => id)).size !== series.length) erreurs.push('deux séries ont le même id');
  if (series.length < 8) erreurs.push('au moins 8 séries attendues');
  return erreurs;
}

if (import.meta.url === pathToFileURL(process.argv[1]).href) {
  const series = JSON.parse(readFileSync(new URL('../data/plus-ou-moins.json', import.meta.url), 'utf8'));
  const erreurs = verifierSeries(series);
  for (const erreur of erreurs) console.error(erreur);
  if (erreurs.length) process.exit(1);
  console.log(`plus-ou-moins.json : ${series.length} séries, ${series.reduce((total, { elements }) => total + elements.length, 0)} valeurs OK`);
}
