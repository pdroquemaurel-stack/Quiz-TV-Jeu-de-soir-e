import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { verifierSeries } from './verifier-plus-ou-moins.js';

const lire = () => JSON.parse(readFileSync(new URL('../data/plus-ou-moins.json', import.meta.url), 'utf8'));

test('plus-ou-moins.json est valide, chaque série avec sa source', () => {
  assert.deepEqual(verifierSeries(lire()), []);
});

test('une valeur qui n\'est pas un nombre, une source absente ou un doublon sont signalés', () => {
  const series = lire();
  series[0].elements[0].valeur = '8 849';
  series[1].source = '';
  series[2].elements.push(series[2].elements[0]);
  const erreurs = verifierSeries(series).join('\n');
  assert.match(erreurs, /valeur doit être un nombre/);
  assert.match(erreurs, /source/);
  assert.match(erreurs, /en double/);
});
