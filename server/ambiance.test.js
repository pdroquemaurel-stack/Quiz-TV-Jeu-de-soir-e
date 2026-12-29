import test from 'node:test';
import assert from 'node:assert/strict';
import { ACCESSOIRES, debloquerAccessoires, porterAccessoire, tenues } from './accessoires.js';
import { ambianceParDefaut, reglerAmbiance } from './ambiance.js';
import { observer } from './commentaires.js';

const joueur = (id, score = 0) => ({ id, pseudo: id.toUpperCase(), couleur: id.charCodeAt(0) - 96, score, medailles: { or: 0, argent: 0, bronze: 0 } });

// Une manche : les nouveaux scores, puis le commentaire.
function manche(salle, scores, numero) {
  observer(salle, `partie:question:${numero}`);
  salle.joueurs.forEach((j, index) => { j.score = scores[index]; });
  return observer(salle, `partie:revelation:${numero}`);
}

test('commentaires : nouveau premier, remontée, série, jamais deux fois de suite le même', () => {
  const salle = { etat: 'partie', joueurs: ['a', 'b', 'c'].map((id) => joueur(id)) };
  assert.equal(manche(salle, [100, 0, 50], 1), null);
  const deux = manche(salle, [100, 300, 50], 2);
  assert.equal(deux.moment, 'nouveauLeader');
  assert.equal(deux.pseudo, 'B');
  const trois = manche(salle, [100, 300, 350], 3);
  assert.equal(trois.moment, 'remontee');
  assert.equal(trois.places, 2);
});

test('commentaires : zéro général à la révélation seulement, correction de score ignorée', () => {
  const salle = { etat: 'partie', joueurs: ['a', 'b'].map((id) => joueur(id)) };
  assert.equal(manche(salle, [0, 0], 1).moment, 'tousRates');
  assert.equal(observer(salle, 'partie:question:2'), null);
  salle.pause = { depuisA: 1 };
  salle.joueurs[0].score = 5000;
  observer(salle, 'partie:question:2');
  salle.pause = null;
  assert.equal(observer(salle, 'partie:question:2'), null);
});

test('commentaires : le même tant que l\'écran ne change pas', () => {
  const salle = { etat: 'partie', joueurs: ['a', 'b'].map((id) => joueur(id)) };
  const premier = manche(salle, [10, 10], 1);
  assert.equal(premier.moment, 'tousJustes');
  assert.equal(observer(salle, 'partie:revelation:1'), premier);
});

test('accessoires : le plus rare est porté, sauf si le joueur a choisi', () => {
  const a = { ...joueur('a'), stats: { parties: 1, remontee: 0, sansMedaille: 0 }, medailles: { or: 1, argent: 0, bronze: 0 } };
  const salle = { etat: 'podium', joueurs: [a] };
  debloquerAccessoires([a]);
  assert.deepEqual(a.accessoires, ['noeud', 'couronne']);
  assert.deepEqual(tenues(salle), { 1: 'couronne' });
  assert.equal(porterAccessoire(salle, a, 'chapeau'), false);
  assert.equal(porterAccessoire(salle, a, 'noeud'), true);
  a.medailles.or = 3;
  debloquerAccessoires([a]);
  assert.equal(a.accessoire, 'noeud');
  assert.equal(a.nouvelAccessoire, 'chapeau');
  assert.equal(porterAccessoire({ ...salle, etat: 'partie' }, a, null), false);
  assert.equal(new Set(ACCESSOIRES.map(({ id }) => id)).size, ACCESSOIRES.length);
});

test('ambiance : réglages un par un, valeurs impossibles refusées', () => {
  const salle = { animateur: 'bavard', ambiance: ambianceParDefaut() };
  assert.equal(salle.ambiance.voix, false);
  assert.equal(reglerAmbiance(salle, { musique: 0 }), true);
  assert.equal(reglerAmbiance(salle, { animateur: 'muet', voix: true }), true);
  assert.deepEqual(salle, { animateur: 'muet', ambiance: { voix: true, musique: 0, sons: 2 } });
  for (const donnees of [null, {}, 'x', { musique: 9 }, { constructor: 1 }, { sons: 1, musique: '2' }]) {
    assert.equal(reglerAmbiance(salle, donnees), false);
  }
  assert.equal(salle.ambiance.sons, 2);
});

test('fiches : une par mode du registre, et une humeur connue', async () => {
  const { modes } = await import('./modes/index.js');
  const { FICHES, HUMEURS } = await import('./fiches.js');
  assert.deepEqual(Object.keys(FICHES).sort(), Object.keys(modes).sort());
  for (const { humeur, minutes, emoji } of Object.values(FICHES)) {
    assert.ok(HUMEURS.includes(humeur) && minutes > 0 && emoji);
  }
});
