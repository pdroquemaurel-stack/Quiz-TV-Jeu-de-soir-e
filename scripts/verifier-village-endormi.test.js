import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { verifierVillageEndormi } from './verifier-village-endormi.js';

const lire = () => JSON.parse(readFileSync(new URL('../data/village-endormi.json', import.meta.url), 'utf8'));

test('village endormi : le fichier du dépôt est bon', () => {
  assert.deepEqual(verifierVillageEndormi(lire()), []);
});

test('village endormi : carte manquante, camp faux, rôle inconnu, règle trop longue', () => {
  assert.equal(verifierVillageEndormi([]).length, 1);
  const donnees = lire();
  donnees.roles[0].camp = 'loups';
  donnees.roles[1].regle = 'a'.repeat(91);
  donnees.roles[2].id = 'dragon';
  assert.equal(verifierVillageEndormi(donnees).length, 4);
});
