import test from 'node:test';
import assert from 'node:assert/strict';
import { ajouterJoueur, creerSalle, fermerSalle, mettreEnPause, reprendrePartie } from '../salles.js';
import { vueJoueur, vueTv } from '../vues.js';
import * as suiteInfernale from './suite-infernale.js';

const { LONGUEUR_DEPART, allonger, avancer, enregistrerReponse, nouvelleSuite, pointsDe, rythme, verifierFinAnticipee } = suiteInfernale;

function partie(t, nombre = 2) {
  t.mock.timers.enable({ apis: ['Date'], now: 1_000_000 });
  const salle = creerSalle('tv');
  t.after(() => fermerSalle(salle));
  for (let i = 0; i < nombre; i++) ajouterJoueur(salle, `J${i}`, `s${i}`);
  Object.assign(salle, { mode: 'suite-infernale', etat: 'partie' });
  suiteInfernale.demarrerPartie(salle);
  salle.etatMode.suite = [0, 1, 2];
  return salle;
}

function repondre(salle, joueur, couleurs) {
  couleurs.forEach((couleur, place) => enregistrerReponse(salle, joueur.id, { couleur, place }));
  verifierFinAnticipee(salle);
}

test('suite : elle s\'allonge en gardant son début, sans trois fois la même couleur', () => {
  let suite = nouvelleSuite();
  assert.equal(suite.length, LONGUEUR_DEPART);
  for (let i = 0; i < 300; i++) {
    const longue = allonger(suite);
    assert.deepEqual(longue.slice(0, -1), suite);
    suite = longue;
  }
  assert.ok(suite.every((c, i) => c >= 0 && c < 4 && !(c === suite[i - 1] && c === suite[i - 2])));
});

test('rythme : de plus en plus rapide, jamais sous 440 ms', () => {
  assert.equal(rythme(3), 800);
  assert.ok(rythme(8) < rythme(5));
  assert.equal(rythme(40), 440);
});

test('points : la suite entière, plus vite c\'est mieux ; une erreur rapporte peu', () => {
  assert.equal(pointsDe({ juste: true, nombre: 4, tempsMs: 0 }, 15000), 600);
  assert.equal(pointsDe({ juste: true, nombre: 4, tempsMs: 15000 }, 15000), 400);
  assert.equal(pointsDe({ juste: false, nombre: 3 }, 15000), 60);
});

test('touches : vérifiées une à une, un double envoi ignoré, la première erreur arrête', (t) => {
  const salle = partie(t);
  const [a, b] = salle.joueurs;
  assert.equal(enregistrerReponse(salle, a.id, { couleur: 0, place: 0 }), false, 'pas pendant l\'écoute');
  avancer(salle);
  assert.equal(enregistrerReponse(salle, a.id, { couleur: 0, place: 0 }), true);
  assert.equal(enregistrerReponse(salle, a.id, { couleur: 0, place: 0 }), false);
  assert.equal(enregistrerReponse(salle, a.id, { couleur: 9, place: 1 }), false);
  assert.equal(enregistrerReponse(salle, a.id, { couleur: 3, place: 1 }), true);
  assert.equal(vueJoueur(salle, a).ecran, 'fini');
  assert.equal(enregistrerReponse(salle, a.id, { couleur: 1, place: 1 }), false);
  repondre(salle, b, [0, 1, 2]);
  assert.equal(salle.etatMode.phase, 'revelation');
  assert.equal(a.score, 20);
  assert.equal(b.score, 450);
});

test('manches : la suite s\'allonge si quelqu\'un a réussi, repart à neuf sinon', (t) => {
  const salle = partie(t);
  const [a, b] = salle.joueurs;
  avancer(salle);
  repondre(salle, a, [0, 1, 2]);
  repondre(salle, b, [3]);
  avancer(salle);
  assert.deepEqual(salle.etatMode.suite.slice(0, 3), [0, 1, 2]);
  assert.equal(salle.etatMode.suite.length, 4);
  avancer(salle);
  t.mock.timers.tick(15000);
  avancer(salle);
  assert.equal(vueJoueur(salle, a).tropLent, true);
  avancer(salle);
  assert.equal(salle.etatMode.suite.length, LONGUEUR_DEPART);
  assert.equal(vueTv(salle).etatMode.recommence, true);
});

test('secret : aucun téléphone ne reçoit la suite avant la révélation, la TV seulement pendant qu\'elle la joue', (t) => {
  const salle = partie(t);
  const [a, b] = salle.joueurs;
  assert.deepEqual(vueTv(salle).etatMode.suite, [0, 1, 2]);
  assert.equal(vueJoueur(salle, a).suite, undefined);
  avancer(salle);
  assert.equal(vueTv(salle).etatMode.suite, undefined);
  repondre(salle, a, [1]);
  assert.equal(vueJoueur(salle, a).suite, undefined);
  repondre(salle, b, [0, 1, 2]);
  assert.deepEqual(vueJoueur(salle, a).suite, [0, 1, 2]);
});

test('reconnexion : le joueur reprend à la touche où il en était', (t) => {
  const salle = partie(t);
  const [a] = salle.joueurs;
  avancer(salle);
  repondre(salle, a, [0, 1]);
  a.connecte = false;
  a.connecte = true;
  assert.equal(vueJoueur(salle, a).nombre, 2);
  assert.equal(enregistrerReponse(salle, a.id, { couleur: 2, place: 2 }), true);
});

test('pause : la TV reprend la suite là où elle s\'était arrêtée', (t) => {
  const salle = partie(t);
  t.mock.timers.tick(3000);
  mettreEnPause(salle);
  t.mock.timers.tick(60000);
  assert.equal(vueTv(salle).etatMode.tempsEcouleMs, 3000);
  reprendrePartie(salle);
  assert.equal(vueTv(salle).etatMode.tempsEcouleMs, 3000);
});
