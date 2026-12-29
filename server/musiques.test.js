import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';

const lire = (chemin) => readFileSync(new URL(`../public/tv/${chemin}`, import.meta.url), 'utf8');

test('Musiques : chaque morceau de sons.js a son fichier et son crédit', () => {
  const bloc = lire('sons.js').match(/const MORCEAUX = \{([\s\S]*?)\n\};/)[1];
  const noms = [...bloc.matchAll(/^  (\w+): \{/gm)].map(([, nom]) => nom);
  assert.equal(noms.length, 6);
  const credits = lire('musiques/CREDITS.txt');
  for (const nom of noms) {
    assert.ok(existsSync(new URL(`../public/tv/musiques/${nom}.mp3`, import.meta.url)), nom);
    assert.ok(credits.includes(`${nom}.mp3`), `crédit de ${nom}`);
  }
});
