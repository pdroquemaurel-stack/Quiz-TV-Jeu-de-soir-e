import test from 'node:test';
import assert from 'node:assert/strict';
import { modes } from '../server/modes/index.js';
import { jouerPartie } from './robots.js';

// Une partie par nombre de joueurs suffit ici ; « node scripts/robots.js 50 » va plus loin.
for (const [id, mode] of Object.entries(modes)) {
  test(`robots : ${id} se joue jusqu'au bout, de ${mode.joueursMin} à 10 joueurs, malgré les coupures`, async () => {
    for (let nombre = mode.joueursMin; nombre <= 10; nombre++) {
      const { etapes } = await jouerPartie(id, nombre, nombre * 7);
      assert.ok(etapes > 0);
    }
  });
}

test('robots : une même graine rejoue la même partie', async () => {
  assert.deepEqual(await jouerPartie('quiz', 4, 42), await jouerPartie('quiz', 4, 42));
});
