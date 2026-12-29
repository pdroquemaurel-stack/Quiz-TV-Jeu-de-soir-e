import test from 'node:test';
import assert from 'node:assert/strict';
import { ajouterJoueur, creerSalle, fermerSalle } from '../salles.js';
import { vueJoueur, vueTv } from '../vues.js';
import * as jeu from './rebus.js';

const rebus = (reponse, ...variantes) => ({ reponse, variantes });

function partie(t) {
  t.mock.timers.enable({ apis: ['Date'], now: 1_000_000 });
  const salle = creerSalle('tv');
  t.after(() => fermerSalle(salle));
  for (const pseudo of ['A', 'B']) ajouterJoueur(salle, pseudo, `s${pseudo}`);
  Object.assign(salle, { mode: 'rebus', etat: 'partie' });
  jeu.demarrerPartie(salle);
  salle.etatMode.questions[0] = { id: 'rb-x', categorie: 'films', emojis: '👑🦁', reponse: 'Le Roi lion', variantes: [] };
  return salle;
}

test('correction : accents, majuscules, articles, tirets et petites fautes sont pardonnés', () => {
  const justes = [
    ['Le Roi lion', 'roi lion'], ['Le Roi lion', 'LE ROI LYON'], ['La Reine des neiges', 'reine neige'], ['Là-haut', 'la haut'],
    ['Chicken Run', 'chickenrun'], ['Avoir un chat dans la gorge', 'un chat dans la gorge'], ['Tomber dans les pommes', 'tomber dan les pomes'],
    ['Œuf à la coque', 'oeuf a la coque'], ['Pharmacien', 'farmacien'], ['Le Mont-Saint-Michel', 'mont st michel'], ['Croque-monsieur', 'croque monsieur'],
    ['Médecin', 'medcein'], ['Les 101 Dalmatiens', '101 dalmatien'],
  ];
  for (const [reponse, essai] of justes) assert.equal(jeu.juger(rebus(reponse), essai), 'juste', `${essai} pour ${reponse}`);
});

test('correction : une autre réponse reste fausse', () => {
  const faux = [['Le Roi lion', 'Tarzan'], ['Rome', 'Dôme du Panthéon'], ['Paris', 'Londres'], ['Cars', 'Taxi'], ['Juge', 'Jupe longue'], ['Lyon', 'Nice']];
  for (const [reponse, essai] of faux) assert.equal(jeu.juger(rebus(reponse), essai), 'faux', `${essai} pour ${reponse}`);
  assert.notEqual(jeu.juger(rebus('Les 101 Dalmatiens'), 'Les 102 Dalmatiens'), 'juste');
});

test('correction : variantes acceptées, et « presque » quand on brûle', () => {
  assert.equal(jeu.juger(rebus('Star Wars', 'La Guerre des étoiles'), 'guerre des etoiles'), 'juste');
  assert.equal(jeu.juger(rebus('Avoir un chat dans la gorge'), 'dans la gorge'), 'presque');
  assert.equal(jeu.juger(rebus('Médecin'), 'medezzin'), 'presque', 'deux fautes sur sept lettres');
});

test('correction : la réponse d\'un autre rébus n\'est jamais acceptée', () => {
  const banque = [rebus('Pompier'), rebus('Plombier')];
  assert.equal(jeu.juger(banque[0], 'plombier', banque), 'faux');
  assert.equal(jeu.juger(banque[0], 'ponpier', banque), 'juste');
});

test('fautes : une inversion compte pour une', () => {
  assert.equal(jeu.fautes('chat', 'caht'), 1);
  assert.equal(jeu.fautes('', 'abc'), 3);
  assert.equal(jeu.fautes('roilion', 'roilion'), 0);
});

test('indices : les tirets gardent espaces et ponctuation, puis viennent les initiales', () => {
  assert.equal(jeu.masquer('L\'Âge de glace', false), '_\'___ __ _____');
  assert.equal(jeu.masquer('L\'Âge de glace', true), 'L\'Â__ d_ g____');
});

test('points : 1 000 tout de suite, 200 à la fin', () => {
  assert.equal(jeu.pointsPourTrouver(0, 45000), 1000);
  assert.equal(jeu.pointsPourTrouver(45000, 45000), 200);
});

test('tirage : les catégories choisies seulement, à tour de rôle, sans doublon, l\'inédit d\'abord', () => {
  const banque = jeu.banqueRebus();
  const tires = jeu.tirerRebus(banque, ['films', 'metiers'], [], 12);
  assert.equal(new Set(tires.map(({ id }) => id)).size, 12);
  assert.equal(tires.filter(({ categorie }) => categorie === 'films').length, 6);
  const films = banque.filter(({ categorie }) => categorie === 'films').map(({ id }) => id);
  const inedits = films.slice(0, 5);
  const suivants = jeu.tirerRebus(banque, ['films'], films.slice(5), 5).map(({ id }) => id);
  assert.deepEqual(suivants.sort(), inedits.sort());
});

test('réglages : au moins une catégorie connue', () => {
  const base = jeu.reglagesParDefaut();
  assert.deepEqual(jeu.validerReglages(base), base);
  assert.equal(jeu.validerReglages({ ...base, categories: [] }), null);
  assert.equal(jeu.validerReglages({ ...base, categories: ['toString'] }), null);
});

test('partie : plusieurs essais, deux indices, et la réponse cachée jusqu\'à la révélation', (t) => {
  const salle = partie(t);
  const [a, b] = salle.joueurs;
  const cachee = () => [vueTv(salle), vueJoueur(salle, a), vueJoueur(salle, b)].every((vue) => !JSON.stringify(vue).includes('Le Roi lion'));
  assert.ok(cachee());
  assert.equal(jeu.enregistrerReponse(salle, a.id, { texte: '   !!' }), false);
  assert.equal(jeu.enregistrerReponse(salle, a.id, { texte: 'Tarzan' }), true);
  assert.equal(vueJoueur(salle, a).dernier.texte, 'Tarzan');
  assert.equal(jeu.echeance(salle), 1_000_000 + 45000 * 0.4);
  jeu.avancer(salle);
  assert.equal(vueTv(salle).etatMode.indice, '__ ___ ____');
  assert.equal(vueTv(salle).etatMode.tempsRestantMs, 45000);
  jeu.avancer(salle);
  assert.equal(vueJoueur(salle, b).indice, 'L_ R__ l___');
  assert.equal(jeu.echeance(salle), 1_000_000 + 45000);
  t.mock.timers.tick(22500);
  jeu.enregistrerReponse(salle, a.id, { texte: 'roi lion' });
  assert.equal(vueJoueur(salle, a).ecran, 'trouve');
  assert.ok(cachee());
  jeu.avancer(salle);
  assert.equal(salle.etatMode.phase, 'revelation');
  assert.equal(vueTv(salle).etatMode.reponse, 'Le Roi lion');
  assert.deepEqual([a.score, b.score], [600, 0]);
});

test('partie : tout le monde a trouvé, on révèle sans attendre', (t) => {
  const salle = partie(t);
  for (const { id } of salle.joueurs) jeu.enregistrerReponse(salle, id, { texte: 'le roi lion' });
  jeu.verifierFinAnticipee(salle);
  assert.equal(salle.etatMode.phase, 'revelation');
});
