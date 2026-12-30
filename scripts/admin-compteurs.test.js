import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import vm from 'node:vm';
import { modes } from '../server/modes/index.js';

// Script classique pour admin.html : exécuté dans un contexte à part pour lire ses fonctions.
const page = vm.createContext({});
vm.runInContext(readFileSync(new URL('./admin-compteurs.js', import.meta.url), 'utf8'), page);
const COMPTEURS = vm.runInContext('COMPTEURS', page);
const { compterJeu, lireContenu } = page;
const brut = (valeur) => JSON.parse(JSON.stringify(valeur));

const dossier = new URL('../data/', import.meta.url);
const contenus = Object.fromEntries(readdirSync(dossier)
  .map((nom) => [nom, lireContenu(nom, readFileSync(new URL(nom, dossier), 'utf8'))]));
const admin = readFileSync(new URL('../admin.html', import.meta.url), 'utf8');

test('chaque jeu du registre a son compteur, et sa fiche dans admin.html', () => {
  assert.deepEqual(Object.keys(COMPTEURS).filter((id) => id !== 'barnabe').sort(), Object.keys(modes).sort());
  for (const id of Object.keys(modes)) assert.match(admin, new RegExp(`id["']?: ?["']${id}["']`), id);
});

test('chaque fichier de data/ est compté quelque part', () => {
  const lus = Object.values(COMPTEURS).flatMap(({ fichiers = [] }) => fichiers);
  assert.deepEqual(Object.keys(contenus).filter((nom) => !lus.includes(nom)), []);
});

test('avec les vrais fichiers, chaque jeu a du contenu et ses répartitions tombent juste', () => {
  for (const id of Object.keys(COMPTEURS)) {
    const compte = compterJeu(id, contenus);
    if (compte.sansContenu) continue;
    assert.ok(compte.nombre > 0, id);
    for (const { titre, lignes } of compte.details) {
      assert.ok(lignes.length > 0, `${id} ${titre}`);
      const total = lignes.reduce((somme, ligne) => somme + ligne.nombre, 0);
      if (/niveau|thème/i.test(titre)) assert.equal(total, compte.nombre, `${id} ${titre}`);
      assert.ok(lignes.every(({ nom }) => !/^Niveau|undefined/.test(nom)), `${id} ${titre}`);
    }
  }
});

test('les éléments écartés à la main ne comptent pas', () => {
  assert.equal(compterJeu('legende', { 'legende.json': [{ garder: true }, { garder: false }] }).nombre, 1);
  assert.equal(compterJeu('geoquiz', { 'geoquiz.json': [{ id: 'a', difficulte: 1, photos: [{}] }, { id: 'b', difficulte: 1, photos: [{}] }], 'geoquiz-exclus.json': ['a'], 'geoquiz-photos.json': {} }).nombre, 1);
});

test('une chanson de deux catégories compte dans les deux, une chanson sans playlist est à part', () => {
  const { nombre, details } = compterJeu('blind-test', {
    'blind-test.json': [{ garder: true, playlists: [1, 2] }, { garder: true, playlists: [] }],
    'playlists-blind-test.json': { 1: { categorie: 'Tubes' }, 2: { categorie: 'Films' } },
  });
  assert.equal(nombre, 2);
  assert.deepEqual(brut(details[0].lignes), [{ nom: 'Films', nombre: 1 }, { nom: 'Sans catégorie', nombre: 1 }, { nom: 'Tubes', nombre: 1 }]);
});

test('un fichier absent est signalé, un .txt compte ses lignes', () => {
  assert.deepEqual(brut(compterJeu('quiz', { 'questions.json': [] })), { manquants: ['questions-images.json'] });
  assert.equal(lireContenu('mots.txt', 'abri\r\nbras\n\n').length, 2);
});
