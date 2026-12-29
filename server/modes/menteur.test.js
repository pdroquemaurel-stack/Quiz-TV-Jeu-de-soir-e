import test from 'node:test';
import assert from 'node:assert/strict';
import { ajouterJoueur, creerSalle, fermerSalle } from '../salles.js';
import { vueJoueur, vueTv } from '../vues.js';
import * as menteur from './menteur.js';

function partie(t, nombre = 3) {
  const salle = creerSalle('tv');
  t.after(() => fermerSalle(salle));
  for (let i = 0; i < nombre; i++) ajouterJoueur(salle, `J${i}`, `s${i}`);
  salle.mode = 'menteur';
  salle.etat = 'partie';
  menteur.demarrerPartie(salle);
  return salle;
}
const joueurDe = (salle, id) => salle.joueurs.find((joueur) => joueur.id === id);

test('menteur : quantité minimale pour surenchérir, pacos compris', () => {
  const min = (quantite, valeur) => [1, 2, 3, 4, 5, 6].map((v) => menteur.quantiteMin({ quantite, valeur }, v));
  assert.deepEqual([1, 2].map((v) => menteur.quantiteMin(null, v)), [null, 1]);
  assert.deepEqual(min(5, 3), [3, 6, 6, 5, 5, 5]);
  assert.deepEqual(min(2, 1), [3, 5, 5, 5, 5, 5]);
  assert.equal(menteur.enchereValide({ quantite: 5, valeur: 3 }, { quantite: 5, valeur: 4 }, 10), true);
  assert.equal(menteur.enchereValide({ quantite: 5, valeur: 3 }, { quantite: 5, valeur: 3 }, 10), false);
  assert.equal(menteur.enchereValide(null, { quantite: 11, valeur: 3 }, 10), false);
  assert.equal(menteur.enchereValide(null, { quantite: 1, valeur: 1 }, 10), false);
  assert.equal(menteur.compterDes({ a: [1, 3, 3], b: [1, 2] }, 3), 4);
  assert.equal(menteur.compterDes({ a: [1, 3, 3], b: [1, 2] }, 1), 2);
});

test('menteur : chacun son tour, et le défi coûte un dé à celui qui a tort', (t) => {
  const salle = partie(t);
  const { etatMode } = salle;
  const [a, b, c] = etatMode.attendus;
  Object.assign(etatMode.des, { [a]: [3, 3, 2, 2], [b]: [1, 4, 4, 4], [c]: [6, 6, 6, 6] });
  assert.equal(menteur.enregistrerReponse(salle, b, { quantite: 1, valeur: 2 }), false);
  assert.equal(menteur.enregistrerReponse(salle, a, { menteur: true }), false);
  assert.equal(menteur.enregistrerReponse(salle, a, { quantite: 3, valeur: 3 }), true);
  assert.equal(menteur.enregistrerReponse(salle, b, { menteur: true }), true);
  // 3 et 3, plus le paco : l'enchère est tenue, b perd un dé.
  assert.equal(etatMode.bilan.perdant, b);
  assert.equal(etatMode.nbDes[b], 3);
  assert.equal(joueurDe(salle, a).score, menteur.POINTS_DEFI);
  menteur.suivant(salle);
  assert.equal(etatMode.tour, b);
  assert.equal(etatMode.des[b].length, 3);
});

test('menteur : les dés des autres ne sortent pas avant la révélation', (t) => {
  const salle = partie(t);
  const { etatMode } = salle;
  assert.ok(vueTv(salle).etatMode.mains.every((main) => main.des === undefined));
  const vue = vueJoueur(salle, joueurDe(salle, etatMode.attendus[1]));
  assert.deepEqual(vue.des, etatMode.des[etatMode.attendus[1]]);
  assert.equal(vue.mains, undefined);
});

test('menteur : le premier sans dé arrête la partie, les dés restants rapportent', (t) => {
  const salle = partie(t);
  const { etatMode } = salle;
  const [a, b, c] = etatMode.attendus;
  etatMode.nbDes[a] = 1;
  Object.assign(etatMode.des, { [a]: [2], [b]: [4, 4, 4, 4, 4], [c]: [5, 5, 5, 5, 5] });
  menteur.enregistrerReponse(salle, a, { quantite: 6, valeur: 2 });
  menteur.enregistrerReponse(salle, b, { menteur: true });
  assert.equal(etatMode.bilan.fin, true);
  assert.equal(joueurDe(salle, b).score, menteur.POINTS_DEFI + etatMode.nbDes[b] * menteur.POINTS_PAR_DE);
  assert.equal(joueurDe(salle, a).score, 0);
  menteur.suivant(salle);
  assert.equal(salle.etat, 'podium');
});

test('menteur : un déconnecté passe son tour, un joueur muet conteste', (t) => {
  const salle = partie(t);
  const { etatMode } = salle;
  const [a, b] = etatMode.attendus;
  joueurDe(salle, a).connecte = false;
  menteur.verifierFinAnticipee(salle);
  assert.equal(etatMode.tour, b);
  menteur.avancer(salle);
  assert.deepEqual([etatMode.enchere.quantite, etatMode.enchere.valeur], [1, 2]);
  menteur.avancer(salle);
  assert.equal(etatMode.phase, 'revelation');
});
