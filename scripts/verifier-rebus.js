// Vérifie data/rebus.json : node scripts/verifier-rebus.js
import { readFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
import { LIBELLES_CATEGORIE, cleRebus, juger } from '../server/modes/rebus.js';

export const MINIMUM_PAR_CATEGORIE = 30;
const EMOJIS_MAX = 5;

// Emojis arrivés après 2018 (Emoji 12 et suivants) : le navigateur du stick ne les a pas toujours.
const TROP_RECENTS = [
  [0x1F6D5, 0x1F6D7], [0x1F6DC, 0x1F6DF], [0x1F6FA, 0x1F6FC], [0x1F7E0, 0x1F7F0], [0x1F90C, 0x1F90F], [0x1F93F, 0x1F93F], [0x1F971, 0x1F972],
  [0x1F977, 0x1F979], [0x1F97B, 0x1F97B], [0x1F9A3, 0x1F9AF], [0x1F9BA, 0x1F9BF], [0x1F9C3, 0x1F9CF], [0x1FA00, 0x1FAFF],
];

export const tropRecent = (emoji) => TROP_RECENTS.some(([debut, fin]) => emoji.codePointAt(0) >= debut && emoji.codePointAt(0) <= fin);
export const enEmojis = (texte) => [...new Intl.Segmenter('fr', { granularity: 'grapheme' }).segment(texte)].map(({ segment }) => segment);

function erreursEmojis(texte) {
  const emojis = enEmojis(texte);
  const erreurs = [];
  if (emojis.length < 2 || emojis.length > EMOJIS_MAX) erreurs.push(`2 à ${EMOJIS_MAX} emojis attendus`);
  for (const emoji of emojis) {
    if (!/\p{Extended_Pictographic}|\u20E3/u.test(emoji)) erreurs.push(`« ${emoji} » n'est pas un emoji`);
    if (/[\u{1F1E6}-\u{1F1FF}]/u.test(emoji)) erreurs.push('pas de drapeau : Windows ne les affiche pas');
    if (emoji.includes('\u200D')) erreurs.push(`« ${emoji} » : pas d'emoji composé`);
    if (tropRecent(emoji)) erreurs.push(`« ${emoji} » est trop récent pour le stick`);
  }
  return erreurs;
}

function erreursDeRebus({ id, categorie, emojis, reponse, variantes }) {
  const erreurs = [];
  if (!/^rb-[a-z0-9-]+$/.test(id)) erreurs.push('id doit être au format rb-…');
  if (!Object.hasOwn(LIBELLES_CATEGORIE, categorie)) erreurs.push('catégorie inconnue');
  if (typeof reponse !== 'string' || reponse.trim() !== reponse || reponse === '' || reponse.length > 50) return [...erreurs, 'reponse : texte de 50 caractères au plus'];
  if (!Array.isArray(variantes) || !variantes.every((variante) => typeof variante === 'string' && cleRebus(variante) !== '')) return [...erreurs, 'variantes : liste de textes attendue'];
  return [...erreurs, ...erreursEmojis(emojis)];
}

// Deux rébus d'une même catégorie ne doivent pas accepter la même réponse.
function confusions(liste) {
  return liste.flatMap((a) => liste.filter((b) => a !== b && a.categorie === b.categorie && juger(a, b.reponse, liste) === 'juste')
    .map((b) => `${a.id} accepte aussi « ${b.reponse} »`));
}

export function verifierRebus(liste) {
  if (!Array.isArray(liste)) return ['le fichier doit contenir une liste'];
  const erreurs = liste.flatMap((rebus) => erreursDeRebus(rebus).map((erreur) => `${rebus.id} : ${erreur}`));
  for (const champ of ['id', 'emojis']) {
    const valeurs = liste.map((rebus) => rebus[champ]);
    valeurs.filter((valeur, i) => valeurs.indexOf(valeur) !== i).forEach((valeur) => erreurs.push(`${champ} en double : ${valeur}`));
  }
  for (const categorie of Object.keys(LIBELLES_CATEGORIE)) {
    const nombre = liste.filter((rebus) => rebus.categorie === categorie).length;
    if (nombre < MINIMUM_PAR_CATEGORIE) erreurs.push(`${categorie} : au moins ${MINIMUM_PAR_CATEGORIE} rébus attendus (${nombre})`);
  }
  return erreurs.length ? erreurs : confusions(liste);
}

if (import.meta.url === pathToFileURL(process.argv[1]).href) {
  const liste = JSON.parse(readFileSync(new URL('../data/rebus.json', import.meta.url), 'utf8'));
  const erreurs = verifierRebus(liste);
  for (const erreur of erreurs) console.error(erreur);
  if (erreurs.length) process.exit(1);
  console.log(`rebus.json : ${liste.length} rébus OK`);
}
