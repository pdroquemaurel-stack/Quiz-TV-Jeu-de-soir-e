import test from 'node:test';
import assert from 'node:assert/strict';
import { ajouterJoueur, creerSalle, fermerSalle } from '../salles.js';
import { vueJoueur, vueTv } from '../vues.js';
import * as rafale from './rafale.js';
import { TYPES, tirerDefis } from './defis-eclair.js';

function partie(t, type) {
  t.mock.timers.enable({ apis: ['Date'], now: 1_000_000 });
  const salle = creerSalle('tv');
  t.after(() => fermerSalle(salle));
  for (let i = 0; i < 3; i++) ajouterJoueur(salle, `J${i}`, `s${i}`);
  Object.assign(salle, { mode: 'rafale', etat: 'partie' });
  rafale.demarrerPartie(salle);
  salle.etatMode.defis[0] = { type, ...TYPES[type].creer() };
  return salle;
}

test('rafale : tous les types avant d\'en revoir un, jamais deux fois de suite', () => {
  for (let i = 0; i < 50; i++) {
    const types = tirerDefis(20).map(({ type }) => type);
    assert.equal(new Set(types.slice(0, 8)).size, 8);
    assert.ok(types.every((type, k) => type !== types[k - 1]));
  }
});

test('rafale : chaque défi a une bonne réponse parmi ses choix', () => {
  for (let i = 0; i < 200; i++) {
    const calcul = TYPES.calcul.creer();
    const foule = TYPES.foule.creer();
    const intrus = TYPES.intrus.creer();
    for (const defi of [calcul, foule]) {
      assert.ok(defi.choix.includes(defi.secret.reponse));
      assert.equal(new Set(defi.choix).size, 4);
    }
    assert.equal(foule.secret.foule.filter((emoji) => emoji === foule.cible).length, foule.secret.reponse);
    assert.equal(intrus.grille.filter((emoji) => emoji === intrus.grille[intrus.secret.reponse]).length, 1);
    const couleur = TYPES.couleur.creer();
    assert.notEqual(couleur.mot, ['Rouge', 'Bleu', 'Jaune', 'Vert'][couleur.encre]);
  }
});

test('rafale : points au rang, mesures égales au même rang, raté à zéro', () => {
  assert.deepEqual(rafale.pointsDesMesures({ a: 900, b: 300, c: null, d: 300 }), { a: 320, b: 500, d: 500 });
});

test('rafale : réflexe, avec faux départ, temps du serveur, et durée d\'attente cachée', (t) => {
  const salle = partie(t, 'reflexe');
  const [a, b, c] = salle.joueurs;
  rafale.avancer(salle);
  assert.equal(salle.etatMode.phase, 'observation');
  assert.equal(vueTv(salle).etatMode.tempsRestantMs, null);
  assert.equal(rafale.enregistrerReponse(salle, a.id, { appui: true }), true);
  rafale.avancer(salle);
  assert.equal(rafale.enregistrerReponse(salle, a.id, { appui: true }), false);
  t.mock.timers.tick(250);
  rafale.enregistrerReponse(salle, b.id, { appui: true });
  t.mock.timers.tick(100);
  rafale.enregistrerReponse(salle, c.id, { appui: true });
  rafale.verifierFinAnticipee(salle);
  assert.deepEqual([a.score, b.score, c.score], [0, 500, 400]);
  assert.equal(vueJoueur(salle, a).fauxDepart, true);
});

test('rafale : la réponse ne part jamais au téléphone pendant le jeu', (t) => {
  const salle = partie(t, 'memoire');
  const [a] = salle.joueurs;
  rafale.avancer(salle);
  assert.equal(vueTv(salle).etatMode.montrer.sequence.length, 5);
  assert.ok(!JSON.stringify(vueJoueur(salle, a)).includes('sequence'));
  rafale.avancer(salle);
  assert.equal(vueTv(salle).etatMode.montrer, undefined);
  assert.equal(rafale.enregistrerReponse(salle, a.id, { sequence: [0, 1] }), false);
  assert.equal(rafale.enregistrerReponse(salle, a.id, { sequence: salle.etatMode.defis[0].secret.sequence }), true);
  rafale.avancer(salle);
  assert.equal(a.score, 500);
});

test('rafale : chrono mental, le plus proche gagne et rien n\'affiche le temps', (t) => {
  const salle = partie(t, 'chrono');
  const [a, b] = salle.joueurs;
  rafale.avancer(salle);
  const cible = salle.etatMode.defis[0].cible * 1000;
  assert.equal(vueJoueur(salle, a).tempsRestantMs, null);
  t.mock.timers.tick(cible - 700);
  rafale.enregistrerReponse(salle, a.id, { appui: true });
  t.mock.timers.tick(1000);
  rafale.enregistrerReponse(salle, b.id, { appui: true });
  rafale.avancer(salle);
  assert.deepEqual([a.score, b.score], [400, 500]);
});
