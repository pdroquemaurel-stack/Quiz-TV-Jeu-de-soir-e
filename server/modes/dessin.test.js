import test from 'node:test';
import assert from 'node:assert/strict';
import { ajouterJoueur, creerSalle, fermerSalle } from '../salles.js';
import { vueJoueur, vueTv } from '../vues.js';
import { appliquer, creerDessin } from '../dessin.js';
import * as dessin from './dessin.js';

function partie(t, nombre = 3) {
  t.mock.timers.enable({ apis: ['Date'], now: 1_000_000 });
  const salle = creerSalle('tv');
  t.after(() => fermerSalle(salle));
  const joueurs = Array.from({ length: nombre }, (_, i) => ajouterJoueur(salle, `J${i}`, `s${i}`).joueur);
  salle.mode = 'dessin';
  salle.etat = 'partie';
  dessin.demarrerPartie(salle);
  const artiste = joueurs.find((joueur) => joueur.id === salle.etatMode.dessinateur);
  return { salle, artiste, autres: joueurs.filter((joueur) => joueur !== artiste) };
}

test('dessin : points, masque et mots à une lettre près', () => {
  assert.equal(dessin.pointsPourTrouver(0, 80000), 1000);
  assert.equal(dessin.pointsPourTrouver(80000, 80000), 300);
  assert.equal(dessin.pointsDuDessinateur([1000, 0]), 500);
  assert.equal(dessin.pointsDuDessinateur([]), 0);
  assert.equal(dessin.masquer('Tour Eiffel'), '____ ______');
  assert.equal(dessin.masquer('Arc-en-ciel', [0]), 'A__-__-____');
  assert.equal(dessin.presque('girafe', 'giraffe'), true);
  assert.equal(dessin.presque('girafe', 'girafe'), false);
  assert.equal(dessin.presque('chat', 'chien'), false);
});

test('dessin : trois mots au choix pour le seul dessinateur, puis le nombre de lettres pour tous', (t) => {
  const { salle, artiste, autres: [a] } = partie(t);
  assert.deepEqual(vueJoueur(salle, artiste).mots.map((mot) => mot.niveau), [1, 2, 3]);
  assert.equal(vueJoueur(salle, a).ecran, 'patienter');
  assert.equal(dessin.enregistrerReponse(salle, a.id, { mot: 0 }), false);
  assert.equal(dessin.enregistrerReponse(salle, artiste.id, { mot: 2 }), true);
  const { mot } = salle.etatMode;
  assert.equal(vueJoueur(salle, artiste).mot, mot);
  // Ni la TV ni les autres ne reçoivent le mot.
  assert.ok(!JSON.stringify(vueTv(salle).etatMode).includes(mot));
  assert.ok(!JSON.stringify(vueJoueur(salle, a)).includes(mot));
  assert.equal(vueTv(salle).etatMode.masque.length, mot.length);
});

test('dessin : tous ont trouvé → révélation, le dessinateur gagne la moyenne', (t) => {
  const { salle, artiste, autres: [a, b] } = partie(t);
  dessin.enregistrerReponse(salle, artiste.id, { mot: 0 });
  const { mot } = salle.etatMode;
  assert.equal(dessin.enregistrerReponse(salle, artiste.id, { proposition: mot }), false);
  dessin.enregistrerReponse(salle, a.id, { proposition: ` ${mot.toUpperCase()} ` });
  dessin.verifierFinAnticipee(salle);
  assert.equal(salle.etatMode.phase, 'dessin');
  t.mock.timers.tick(40000);
  dessin.enregistrerReponse(salle, b.id, { proposition: mot });
  dessin.verifierFinAnticipee(salle);
  assert.equal(salle.etatMode.phase, 'revelation');
  assert.deepEqual([a.score, b.score, artiste.score], [1000, 650, 825]);
});

test('dessin : le dessinateur part → révélation ; deux indices tombent avant la fin', (t) => {
  const { salle, artiste } = partie(t);
  dessin.enregistrerReponse(salle, artiste.id, { mot: 0 });
  salle.etatMode.indices = [0, 1];
  dessin.avancer(salle);
  dessin.avancer(salle);
  assert.equal(salle.etatMode.phase, 'dessin');
  assert.notEqual(vueTv(salle).etatMode.masque[0], '_');
  artiste.connecte = false;
  dessin.verifierFinAnticipee(salle);
  assert.equal(salle.etatMode.phase, 'revelation');
});

test('dessin : traits transmis à la TV, dessin entier sur demande, rien pour les autres', (t) => {
  const { salle, artiste, autres: [a] } = partie(t);
  dessin.enregistrerReponse(salle, artiste.id, { mot: 0 });
  const operations = [{ t: 'trait', c: 1, e: 1, p: [0, 0, 10, 10] }, { t: 'suite', p: [20, 20] }];
  assert.equal(dessin.recevoirDirect(salle, a.id, { operations }), null);
  assert.equal(dessin.recevoirDirect(salle, artiste.id, { operations }).tv.operations.length, 2);
  assert.deepEqual(dessin.recevoirDirect(salle, null, { demander: true }).moi.tout, [{ t: 'trait', c: 1, e: 1, p: [0, 0, 10, 10, 20, 20] }]);
  assert.equal(dessin.recevoirDirect(salle, a.id, { demander: true }), null);
});

test('opérations de dessin : hors feuille, couleur inconnue ou mal formées, refusées ; annuler et effacer', () => {
  const feuille = creerDessin();
  for (const mauvaise of [null, {}, { t: 'trait', c: 99, e: 0, p: [1, 1] }, { t: 'trait', c: 1, e: 0, p: [2000, 1] },
    { t: 'trait', c: 1, e: 0, p: [1] }, { t: 'suite', p: [1, 1] }, { t: 'pot', c: 1, x: -1, y: 0 }, { t: 'annuler' }]) {
    assert.equal(appliquer(feuille, mauvaise), null);
  }
  appliquer(feuille, { t: 'trait', c: 1, e: 0, p: [1, 1] });
  appliquer(feuille, { t: 'pot', c: 2, x: 5, y: 5 });
  appliquer(feuille, { t: 'annuler' });
  assert.deepEqual([feuille.operations.length, feuille.points], [1, 1]);
  appliquer(feuille, { t: 'effacer' });
  assert.equal(feuille.operations.length, 0);
});
