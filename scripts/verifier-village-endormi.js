// Vérifie data/village-endormi.json : les cartes de rôle du Village endormi.
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

// Les rôles que le serveur sait jouer. Un rôle de plus demande du code (server/modes/village-endormi.js).
const CAMPS = { villageois: 'village', loup: 'loups', voyante: 'village', sorciere: 'village', chasseur: 'village', garde: 'village', bouffon: 'bouffon' };
export const LONGUEUR_MAX_REGLE = 90;

export function verifierVillageEndormi(donnees) {
  if (!Array.isArray(donnees?.roles)) return ['Le fichier doit contenir une liste « roles ».'];
  const erreurs = [];
  const ids = donnees.roles.map(({ id }) => id);
  for (const id of Object.keys(CAMPS)) if (ids.filter((autre) => autre === id).length !== 1) erreurs.push(`${id} : il faut cette carte une fois, et une seule.`);
  for (const { id, nom, camp, regle } of donnees.roles) {
    if (!Object.hasOwn(CAMPS, id)) erreurs.push(`${id} : rôle inconnu du serveur.`);
    else if (camp !== CAMPS[id]) erreurs.push(`${id} : camp « ${camp} » au lieu de « ${CAMPS[id]} ».`);
    if (typeof nom !== 'string' || nom.trim() === '') erreurs.push(`${id} : nom manquant.`);
    if (typeof regle !== 'string' || regle.trim() === '' || regle.length > LONGUEUR_MAX_REGLE) erreurs.push(`${id} : règle vide ou de plus de ${LONGUEUR_MAX_REGLE} caractères.`);
  }
  return erreurs;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const donnees = JSON.parse(readFileSync(new URL('../data/village-endormi.json', import.meta.url), 'utf8'));
  const erreurs = verifierVillageEndormi(donnees);
  for (const erreur of erreurs) console.error(`✖ ${erreur}`);
  if (erreurs.length) process.exit(1);
  console.log(`village-endormi.json : ${donnees.roles.length} cartes OK`);
}
