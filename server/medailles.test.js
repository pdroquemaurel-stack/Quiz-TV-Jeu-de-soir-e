import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  attribuerMedailles, classementGlobal, estDepartage, passerAuPodium, trouverGrandGagnant,
} from './medailles.js';

const scores = (...liste) => liste.map((score, index) => ({ id: `j${index + 1}`, score }));
const globaux = (...liste) => liste.map((pointsGlobaux, index) => ({ id: `j${index + 1}`, pointsGlobaux }));

test('médailles : cas normal, le 4e n\'a rien', () => {
  assert.deepEqual(attribuerMedailles(scores(500, 3000, 1200, 2000)), {
    j2: 'or', j4: 'argent', j3: 'bronze',
  });
});

test('médailles : égalité en tête, deux ors puis un bronze', () => {
  assert.deepEqual(attribuerMedailles(scores(3000, 3000, 1000, 500)), {
    j1: 'or', j2: 'or', j3: 'bronze',
  });
});

test('médailles : égalité en 2e place, deux argents et pas de bronze', () => {
  assert.deepEqual(attribuerMedailles(scores(3000, 2000, 2000, 500)), {
    j1: 'or', j2: 'argent', j3: 'argent',
  });
});

test('médailles : un score de 0 ne rapporte rien, même sur le podium', () => {
  assert.deepEqual(attribuerMedailles(scores(800, 0, 0)), { j1: 'or' });
  assert.deepEqual(attribuerMedailles(scores(0, 0)), {});
});

test('médailles : à 2 joueurs, or et argent', () => {
  assert.deepEqual(attribuerMedailles(scores(700, 900)), { j2: 'or', j1: 'argent' });
});

test('grand gagnant : seul en tête, une fois tous les jeux joués', () => {
  assert.equal(trouverGrandGagnant(globaux(5, 3, 1), 3, 3), 'j1');
  assert.equal(trouverGrandGagnant(globaux(5, 3, 1), 4, 3), 'j1');
});

test('grand gagnant : personne avant le dernier jeu ou à égalité en tête', () => {
  assert.equal(trouverGrandGagnant(globaux(40, 3), 2, 3), null);
  assert.equal(trouverGrandGagnant(globaux(6, 6, 2), 3, 3), null);
  assert.equal(trouverGrandGagnant(globaux(0, 0), 3, 3), null);
});

test('départage : égalité en tête après le dernier jeu seulement', () => {
  assert.equal(estDepartage(globaux(6, 6, 2), 3, 3), true);
  assert.equal(estDepartage(globaux(6, 6, 2), 2, 3), false);
  assert.equal(estDepartage(globaux(6, 5), 3, 3), false);
});

test('classement global : trié, ex æquo au même rang, écart au leader', () => {
  const lignes = classementGlobal(globaux(2, 5, 5, 0));
  assert.deepEqual(lignes.map((l) => [l.id, l.rang, l.ecartAuLeader]), [
    ['j2', 1, 0], ['j3', 1, 0], ['j1', 3, 3], ['j4', 4, 5],
  ]);
});

test('passer au podium : points globaux et médailles ajoutés aux joueurs', () => {
  const joueur = (id, score, pointsGlobaux) => ({
    id, score, pointsGlobaux, medailles: { or: 0, argent: 0, bronze: 0 },
  });
  const salle = { etat: 'partie', joueurs: [joueur('a', 900, 4), joueur('b', 900, 0), joueur('c', 0, 1)] };
  passerAuPodium(salle);
  assert.equal(salle.etat, 'podium');
  assert.deepEqual(salle.medaillesPartie, { a: 'or', b: 'or' });
  assert.deepEqual(salle.joueurs.map((j) => j.pointsGlobaux), [19, 15, 1]);
  assert.deepEqual(salle.joueurs[0].medailles, { or: 1, argent: 0, bronze: 0 });
});

test('points globaux : dégressifs pour tous ceux qui ont marqué, ex æquo au même rang', () => {
  const joueurs = [1200, 1100, 900, 900, 800, 700, 600, 500, 400, 0].map((score, i) => (
    { id: `j${i}`, score, pointsGlobaux: 0, medailles: { or: 0, argent: 0, bronze: 0 } }
  ));
  const salle = { etat: 'partie', joueurs };
  passerAuPodium(salle);
  assert.deepEqual(joueurs.map((j) => j.pointsGlobaux), [15, 12, 10, 10, 6, 5, 4, 3, 2, 0]);
});
