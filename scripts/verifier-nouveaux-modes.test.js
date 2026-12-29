import test from 'node:test';
import assert from 'node:assert/strict';
import { CONTENUS, lireContenu, verifierContenu } from './verifier-nouveaux-modes.js';

for (const [fichier, regles] of Object.entries(CONTENUS)) {
  test(`${fichier} : contenu valide`, () => {
    assert.deepEqual(verifierContenu(lireContenu(fichier), regles), []);
  });
}

test('le vérificateur signale id, doublon, champ en trop et minimum', () => {
  const regles = { ...CONTENUS['dessin.json'], minimum: 3 };
  const erreurs = verifierContenu([{ id: 'ds-chat', mot: 'Chat', niveau: 1 }, { id: 'chats', mot: 'Chats', niveau: 4, x: 1 }], regles);
  for (const attendu of ['id doit', 'mot en double', 'niveau doit', 'en trop', 'au moins 3']) {
    assert.ok(erreurs.some((erreur) => erreur.includes(attendu)), attendu);
  }
});
