import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { runInNewContext } from 'node:vm';
import { modes } from './modes/index.js';

const lire = (chemin) => readFileSync(new URL(`../public/commun/${chemin}`, import.meta.url), 'utf8');

// Script classique de la page : on ne lit que ses tables, sans poser le décor.
const { MONDES, mondeDuJeu } = runInNewContext(`${lire('decor.js').replace(/\nposerDecor\(\);\s*$/, '')}\n({ MONDES, mondeDuJeu })`);

test('chaque jeu a un monde de couleur, et un seul', () => {
  const ranges = Object.values(MONDES).flat();
  assert.deepEqual([...ranges].sort(), Object.keys(modes).sort());
  for (const id of Object.keys(modes)) assert.notEqual(mondeDuJeu(id), 'soiree', id);
});

test('chaque monde a ses couleurs dans theme.css', () => {
  const theme = lire('theme.css');
  for (const monde of ['soiree', ...Object.keys(MONDES)]) assert.ok(theme.includes(`[data-monde="${monde}"]`), monde);
});
