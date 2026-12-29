import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { verifierRebus } from './verifier-rebus.js';

const lire = () => JSON.parse(readFileSync(new URL('../data/rebus.json', import.meta.url), 'utf8'));

test('rebus.json est valide', () => {
  assert.deepEqual(verifierRebus(lire()), []);
});

test('emoji trop récent, drapeau, emoji composé et confusion sont signalés', () => {
  const erreursAvec = (emojis) => {
    const liste = lire();
    liste[0].emojis = emojis;
    return verifierRebus(liste).join('\n');
  };
  assert.match(erreursAvec('🦁🪓'), /trop récent/);
  assert.match(erreursAvec('🦁🇫🇷'), /drapeau/);
  assert.match(erreursAvec('🦁👨‍🚀'), /composé/);
  assert.match(erreursAvec('🦁a'), /n'est pas un emoji/);
  const liste = lire();
  liste[1].variantes.push(liste[0].reponse);
  assert.match(verifierRebus(liste).join('\n'), /accepte aussi/);
});
