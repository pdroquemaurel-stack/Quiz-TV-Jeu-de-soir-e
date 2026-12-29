import test from 'node:test';
import assert from 'node:assert/strict';
import { ajouterJoueur, creerSalle, fermerSalle } from '../salles.js';
import { vueJoueur, vueTv } from '../vues.js';
import { modes } from './index.js';
import { multiplicateur } from './vrai-faux.js';
import { banqueSondage, placeDe } from './sondage.js';
import { pointsDeLOrdre } from './dans-l-ordre.js';

function partie(t, idMode, nombre) {
  t.mock.timers.enable({ apis: ['Date'], now: 1_000_000 });
  const salle = creerSalle('tv');
  t.after(() => fermerSalle(salle));
  for (let i = 0; i < nombre; i++) ajouterJoueur(salle, `J${i}`, `s${i}`);
  Object.assign(salle, { mode: idMode, etat: 'partie' });
  modes[idMode].demarrerPartie(salle);
  return salle;
}

test('vrai ou faux : les points montent avec la série, une erreur la casse', (t) => {
  assert.deepEqual([1, 2, 3, 4, 5, 9].map(multiplicateur), [1, 1, 2, 2, 3, 3]);
  const salle = partie(t, 'vrai-faux', 2);
  const [a, b] = salle.joueurs;
  const mode = modes['vrai-faux'];
  for (let i = 0; i < 3; i++) {
    const { vrai } = salle.etatMode.questions[i];
    // Rien ne dit la réponse avant la révélation.
    assert.equal(vueJoueur(salle, a).vrai, undefined);
    assert.equal(vueTv(salle).etatMode.vrai, undefined);
    assert.equal(mode.enregistrerReponse(salle, a.id, { vrai: 'oui' }), false);
    mode.enregistrerReponse(salle, a.id, { vrai });
    mode.enregistrerReponse(salle, b.id, { vrai: i === 1 ? !vrai : vrai });
    mode.verifierFinAnticipee(salle);
    mode.suivant(salle);
  }
  assert.deepEqual([a.score, b.score], [100 + 100 + 200, 200]);
});

test('sondage : variantes reconnues, doublons comptés une fois, réponses cachées avant la fin', (t) => {
  const question = banqueSondage().find(({ id }) => id === 'so-001');
  assert.equal(placeDe(question, 'une brosse à dents'), 0);
  assert.equal(placeDe(question, 'mon sourire'), -1);
  const salle = partie(t, 'sondage', 2);
  const [a, b] = salle.joueurs;
  salle.etatMode.questions[0] = question;
  assert.equal(vueJoueur(salle, a).reponses, undefined);
  modes.sondage.enregistrerReponse(salle, a.id, { essais: ['Chargeur', 'chargeur de téléphone', 'crème solaire'] });
  assert.equal(modes.sondage.enregistrerReponse(salle, b.id, { essais: ['a', 'b', 'c', 'd'] }), false);
  modes.sondage.enregistrerReponse(salle, b.id, { essais: ['rien'] });
  modes.sondage.verifierFinAnticipee(salle);
  assert.deepEqual([a.score, b.score], [400 + 300, 0]);
  assert.deepEqual(vueTv(salle).etatMode.reponses[1].trouvePar, [a.id]);
});

test('dans l\'ordre : éléments mélangés, bon ordre jamais envoyé avant la révélation', (t) => {
  assert.deepEqual(pointsDeLOrdre([0, 1, 2, 3], 0, 30000), { bienPlaces: 4, points: 1200 });
  assert.deepEqual(pointsDeLOrdre([0, 1, 3, 2], 0, 30000), { bienPlaces: 2, points: 400 });
  const salle = partie(t, 'dans-l-ordre', 2);
  const mode = modes['dans-l-ordre'];
  const [a] = salle.joueurs;
  const { elements } = salle.etatMode.questions[0];
  const affiches = vueJoueur(salle, a).elements;
  assert.notDeepEqual(affiches, elements.map(({ nom }) => nom));
  for (const ordre of [[0, 1, 2], [0, 0, 1, 2], [0, 1, 2, 4], 'abcd']) assert.equal(mode.enregistrerReponse(salle, a.id, { ordre }), false);
  mode.enregistrerReponse(salle, a.id, { ordre: elements.map(({ nom }) => affiches.indexOf(nom)) });
  assert.equal(vueJoueur(salle, a).ecran, 'envoye');
  assert.equal(vueJoueur(salle, a).reponse, undefined);
  mode.avancer(salle);
  assert.equal(a.score, 1200);
});

test('deux vérités : l\'auteur ne vote pas, trouver et piéger rapportent', (t) => {
  const salle = partie(t, 'deux-verites', 3);
  const mode = modes['deux-verites'];
  for (const joueur of salle.joueurs) mode.enregistrerReponse(salle, joueur.id, { phrases: ['un', 'deux', 'trois'], mensonge: 1 });
  mode.verifierFinAnticipee(salle);
  const { auteur, mensonge, phrases } = salle.etatMode.passages[0];
  assert.equal(phrases[mensonge], 'deux');
  const [b, c] = salle.joueurs.filter((joueur) => joueur.id !== auteur);
  assert.equal(vueJoueur(salle, b).mensonge, undefined);
  assert.equal(vueTv(salle).etatMode.mensonge, undefined);
  assert.equal(mode.enregistrerReponse(salle, auteur, { vote: 0 }), false);
  mode.enregistrerReponse(salle, b.id, { vote: mensonge });
  mode.enregistrerReponse(salle, c.id, { vote: (mensonge + 1) % 3 });
  mode.verifierFinAnticipee(salle);
  const lAuteur = salle.joueurs.find((joueur) => joueur.id === auteur);
  assert.deepEqual([b.score, c.score, lAuteur.score], [500, 0, 250]);
});

test('mot interdit : carte vue par l\'orateur et le censeur seulement, double appui ignoré', (t) => {
  const salle = partie(t, 'mot-interdit', 4);
  const mode = modes['mot-interdit'];
  mode.avancer(salle);
  const { orateur, censeur } = salle.etatMode;
  const de = (id) => salle.joueurs.find((joueur) => joueur.id === id);
  const [devineur] = salle.joueurs.filter(({ id }) => id !== orateur && id !== censeur);
  const { mot } = vueJoueur(salle, de(orateur));
  assert.equal(vueJoueur(salle, de(censeur)).mot, mot);
  assert.equal(vueJoueur(salle, devineur).mot, undefined);
  assert.ok(!JSON.stringify(vueTv(salle).etatMode).includes(`"${mot}"`));
  assert.equal(mode.enregistrerReponse(salle, orateur, { carte: 0, trouvePar: censeur }), false);
  assert.equal(mode.enregistrerReponse(salle, orateur, { carte: 0, trouvePar: devineur.id }), true);
  assert.equal(mode.enregistrerReponse(salle, orateur, { carte: 0, trouvePar: devineur.id }), false);
  assert.equal(mode.enregistrerReponse(salle, devineur.id, { carte: 1, interdit: true }), false);
  assert.equal(mode.enregistrerReponse(salle, censeur, { carte: 1, interdit: true }), true);
  mode.avancer(salle);
  assert.deepEqual([de(orateur).score, devineur.score, de(censeur).score], [200, 200, 0]);
});
