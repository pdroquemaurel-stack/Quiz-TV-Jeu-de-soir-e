import { afterEach, test } from 'node:test';
import assert from 'node:assert/strict';
import * as jeu from './village-endormi.js';
import { lireComposition, proposerComposition, raisonDuRefus, totalDe } from './village-composition.js';
import {
  ajouterJoueur, creerSalle, demarrerPartie, exclureJoueur, fermerSalle, reglerMode, salles,
} from '../salles.js';
import { vueJoueur, vueTv } from '../vues.js';

afterEach(() => { for (const salle of Object.values(salles)) fermerSalle(salle); });

const NOMS = ['Ana', 'Bob', 'Cleo', 'Dan', 'Eve', 'Fred', 'Gus', 'Hana', 'Ivo', 'Jo'];
const VIDE = { villageois: 0, loup: 0, voyante: 0, sorciere: 0, chasseur: 0, garde: 0, bouffon: 0 };

function salleDe(nombre) {
  const salle = creerSalle('tv');
  for (const nom of NOMS.slice(0, nombre)) ajouterJoueur(salle, nom, `s-${nom}`);
  salle.mode = jeu.id;
  salle.formatValide = true;
  return salle;
}

// Une partie aux rôles imposés : partie('loup', 'voyante', …), Ana reçoit le premier.
function partie(...roles) {
  const salle = salleDe(roles.length);
  demarrerPartie(salle);
  salle.etatMode.roles = Object.fromEntries(salle.joueurs.map((joueur, i) => [joueur.id, roles[i]]));
  return salle;
}

const idDe = (salle, nom) => salle.joueurs.find((joueur) => joueur.pseudo === nom).id;
const vueDe = (salle, nom) => vueJoueur(salle, salle.joueurs.find((joueur) => joueur.pseudo === nom));
const viser = (salle, qui, cible) => jeu.enregistrerReponse(salle, idDe(salle, qui), { cible: cible && idDe(salle, cible) });
const couper = (salle, nom) => { salle.joueurs.find((joueur) => joueur.pseudo === nom).connecte = false; };
const morts = (salle) => vueTv(salle).etatMode.morts.map(({ id }) => salle.joueurs.find((joueur) => joueur.id === id).pseudo);

// choix : { Ana: 'Bob' } pour chaque moment de la nuit.
function passerLaNuit(salle, premier = {}, deuxieme = {}) {
  assert.equal(salle.etatMode.phase, 'nuit1');
  for (const [qui, cible] of Object.entries(premier)) assert.ok(viser(salle, qui, cible), `${qui} vise ${cible}`);
  jeu.avancer(salle);
  for (const [qui, cible] of Object.entries(deuxieme)) assert.ok(viser(salle, qui, cible), `${qui} vise ${cible}`);
  jeu.avancer(salle);
  assert.equal(salle.etatMode.phase, 'annonce');
}

function voter(salle, votes) {
  assert.equal(salle.etatMode.phase, 'debat');
  jeu.avancer(salle);
  for (const [qui, cible] of Object.entries(votes)) assert.ok(viser(salle, qui, cible), `${qui} vote ${cible}`);
  jeu.avancer(salle);
}

test('composition : la proposition du serveur est jouable de 5 à 10 joueurs', () => {
  for (let nombre = 1; nombre <= 10; nombre++) assert.equal(totalDe(proposerComposition(nombre)), Math.max(1, nombre), `${nombre}`);
  for (let nombre = 5; nombre <= 10; nombre++) assert.equal(raisonDuRefus(proposerComposition(nombre), nombre), null, `${nombre} joueurs`);
});

test('composition : refus expliqué, sans loup, trop de loups ou mauvais total', () => {
  assert.match(raisonDuRefus({ ...VIDE, villageois: 6 }, 6), /Sans loup/);
  assert.match(raisonDuRefus({ ...VIDE, loup: 3, villageois: 3 }, 6), /Trop de loups/);
  assert.match(raisonDuRefus({ ...VIDE, loup: 1, villageois: 3 }, 6), /4 cartes pour 6 joueurs/);
  assert.equal(raisonDuRefus({ ...VIDE, loup: 2, villageois: 4 }, 6), null);
});

test('composition : ce qui vient d\'un téléphone est contrôlé', () => {
  assert.deepEqual(lireComposition({ ...VIDE, loup: 1 }), { ...VIDE, loup: 1 });
  for (const mauvaise of [null, 'loup', [], {}, { ...VIDE, loup: -1 }, { ...VIDE, loup: 1.5 }, { ...VIDE, voyante: 2 }, { ...VIDE, dragon: 1 }]) assert.equal(lireComposition(mauvaise), null);
});

test('réglages : l\'hôte choisit ses cartes, un refus garde les anciennes et propose mieux', () => {
  const salle = salleDe(6);
  const choisies = { ...VIDE, loup: 1, voyante: 1, villageois: 4 };
  assert.ok(reglerMode(salle, { debat: 60, cartes: choisies }));
  assert.ok(reglerMode(salle, { debat: 60, cartes: { ...VIDE, villageois: 6 } }));
  const { composition } = jeu.vueReglages(salle);
  assert.deepEqual(composition.cartes, choisies);
  assert.match(composition.refus.raison, /Sans loup/);
  assert.deepEqual(composition.proposition, proposerComposition(6));
  assert.equal(reglerMode(salle, { debat: 61, cartes: null }), false);
  demarrerPartie(salle);
  assert.deepEqual(salle.etatMode.composition, choisies);
  assert.equal(Object.values(salle.etatMode.roles).filter((role) => role === 'villageois').length, 4);
});

test('réglages : si le nombre de joueurs a changé, le serveur adapte la composition et le dit', () => {
  const salle = salleDe(6);
  reglerMode(salle, { debat: 60, cartes: { ...VIDE, loup: 1, voyante: 1, villageois: 4 } });
  ajouterJoueur(salle, 'Gus', 's-Gus');
  demarrerPartie(salle);
  assert.deepEqual(salle.etatMode.composition, proposerComposition(7));
  assert.equal(vueTv(salle).etatMode.adaptee, true);
});

test('secret : ni la TV ni un téléphone en jeu ne reçoit le rôle d\'un autre', () => {
  const salle = partie('loup', 'voyante', 'sorciere', 'chasseur', 'garde', 'bouffon', 'villageois', 'villageois');
  const secrets = /"(role|nom)":"(loup|Loup|voyante|Voyante|sorciere|Sorcière|chasseur|Chasseur|garde|Garde de nuit|bouffon|Bouffon)"/;
  for (let i = 0; i < 6 && salle.etatMode.phase !== 'fin'; i++) {
    const tv = vueTv(salle).etatMode;
    assert.doesNotMatch(JSON.stringify({ ...tv, composition: null, morts: null, evenement: null }), secrets, tv.phase);
    assert.deepEqual(tv.morts.map(({ id }) => id), salle.etatMode.elimines);
    // Gus n'est qu'un villageois : rien ne lui parle des autres.
    if (salle.etatMode.elimines.length === 0) assert.doesNotMatch(JSON.stringify(vueDe(salle, 'Gus')), secrets, tv.phase);
    jeu.avancer(salle);
  }
});

test('la nuit, tous les téléphones en vie se ressemblent', () => {
  const salle = partie('loup', 'voyante', 'sorciere', 'chasseur', 'garde', 'bouffon', 'villageois', 'villageois');
  jeu.avancer(salle);
  for (const phase of ['nuit1', 'nuit2']) {
    assert.equal(salle.etatMode.phase, phase);
    const vues = salle.joueurs.map((joueur) => vueJoueur(salle, joueur));
    const formes = vues.map((vue) => `${vue.ecran} ${Object.keys(vue).filter((cle) => vues[7][cle] !== undefined).length} ${vue.joueurs.map(({ id }) => id)}`);
    assert.equal(new Set(formes).size, 1);
    for (const vue of vues) {
      assert.ok(vue.consigne.length > 0 && vue.consigne.length <= 48, vue.consigne);
      assert.ok(vue.info.length > 0 && vue.info.length <= 48, vue.info);
    }
    // La TV ne dit pas qui a déjà touché.
    viser(salle, 'Hana', 'Ana');
    assert.doesNotMatch(JSON.stringify(vueTv(salle).etatMode), /ontVu|ontVote|reponses|attendus/);
    jeu.avancer(salle);
  }
});

test('nuit : la meute dévore, le garde protège, la sorcière sauve ou empoisonne', () => {
  const roles = ['loup', 'loup', 'sorciere', 'garde', 'villageois', 'villageois', 'villageois'];
  let salle = partie(...roles);
  jeu.avancer(salle);
  passerLaNuit(salle, { Ana: 'Eve', Bob: 'Eve' });
  assert.deepEqual(morts(salle), ['Eve']);

  salle = partie(...roles);
  jeu.avancer(salle);
  passerLaNuit(salle, { Ana: 'Eve', Dan: 'Eve' });
  assert.deepEqual(morts(salle), []);
  // Jamais deux nuits de suite la même personne.
  jeu.avancer(salle);
  voter(salle, {});
  jeu.avancer(salle);
  assert.equal(viser(salle, 'Dan', 'Eve'), false);
  assert.ok(viser(salle, 'Dan', 'Fred'));

  salle = partie(...roles);
  jeu.avancer(salle);
  passerLaNuit(salle, { Ana: 'Eve' }, { Cleo: 'Eve' });
  assert.deepEqual(morts(salle), []);
  assert.deepEqual(salle.etatMode.fioles, { vie: false, mort: true });

  salle = partie(...roles);
  jeu.avancer(salle);
  passerLaNuit(salle, { Ana: 'Eve' }, { Cleo: 'Ana' });
  assert.deepEqual(morts(salle), ['Eve', 'Ana']);
  assert.deepEqual(salle.etatMode.fioles, { vie: true, mort: false });
});

test('nuit : un loup ne vise pas sa meute, la voyante apprend, et chacun peut changer d\'avis', () => {
  const salle = partie('loup', 'loup', 'voyante', 'villageois', 'villageois', 'villageois');
  jeu.avancer(salle);
  assert.equal(viser(salle, 'Ana', 'Bob'), false);
  assert.ok(viser(salle, 'Ana', 'Dan'));
  assert.deepEqual(vueDe(salle, 'Bob').marques, [{ id: idDe(salle, 'Dan'), couleur: salle.joueurs[0].couleur }]);
  assert.deepEqual(vueDe(salle, 'Dan').marques, []);
  assert.ok(viser(salle, 'Ana', 'Eve'));
  assert.ok(viser(salle, 'Cleo', 'Ana'));
  jeu.avancer(salle);
  assert.equal(vueDe(salle, 'Cleo').info, 'Ana : c\'est un loup !');
  jeu.avancer(salle);
  assert.deepEqual(vueDe(salle, 'Cleo').carte.memo, ['Ana : loup']);
  assert.deepEqual(morts(salle), ['Eve']);
});

test('jour : le plus désigné part ; égalité ou « personne », personne ne part', () => {
  const roles = ['loup', 'villageois', 'villageois', 'villageois', 'villageois', 'villageois'];
  const jouer = (votes) => {
    const salle = partie(...roles);
    jeu.avancer(salle);
    passerLaNuit(salle);
    jeu.avancer(salle);
    voter(salle, votes);
    return salle;
  };
  assert.deepEqual(morts(jouer({ Ana: 'Bob', Cleo: 'Bob', Dan: 'Ana' })), ['Bob']);
  assert.deepEqual(morts(jouer({ Ana: 'Bob', Dan: 'Ana' })), []);
  assert.deepEqual(morts(jouer({ Ana: 'Bob', Dan: null, Cleo: null })), []);
  assert.deepEqual(morts(jouer({})), []);
  const gagnee = jouer({ Bob: 'Ana', Cleo: 'Ana' });
  jeu.avancer(gagnee);
  assert.equal(gagnee.etatMode.gagnant, 'village');
  assert.equal(gagnee.joueurs[1].score, jeu.POINTS.village + jeu.POINTS.survie);
  assert.equal(gagnee.joueurs[0].score, 0);
});

test('chasseur : éliminé, il emporte quelqu\'un ; déconnecté, il ne bloque rien', () => {
  let salle = partie('loup', 'chasseur', 'villageois', 'villageois', 'villageois', 'villageois');
  jeu.avancer(salle);
  passerLaNuit(salle, { Ana: 'Bob' });
  jeu.avancer(salle);
  assert.equal(salle.etatMode.phase, 'chasseur');
  assert.equal(vueDe(salle, 'Bob').ecran, 'viser');
  assert.equal(viser(salle, 'Cleo', 'Ana'), false);
  assert.ok(viser(salle, 'Bob', 'Ana'));
  jeu.avancer(salle);
  assert.deepEqual(morts(salle), ['Bob', 'Ana']);
  jeu.avancer(salle);
  assert.equal(salle.etatMode.gagnant, 'village');

  salle = partie('loup', 'chasseur', 'villageois', 'villageois', 'villageois', 'villageois');
  jeu.avancer(salle);
  passerLaNuit(salle, { Ana: 'Bob' });
  couper(salle, 'Bob');
  jeu.avancer(salle);
  assert.equal(salle.etatMode.phase, 'debat');
});

test('bouffon : éliminé par le vote, il gagne ses points et la partie continue', () => {
  const salle = partie('loup', 'bouffon', 'villageois', 'villageois', 'villageois', 'villageois');
  jeu.avancer(salle);
  passerLaNuit(salle);
  jeu.avancer(salle);
  voter(salle, { Cleo: 'Bob', Dan: 'Bob' });
  assert.equal(vueTv(salle).etatMode.evenement.bouffon, true);
  jeu.avancer(salle);
  assert.equal(salle.etatMode.phase, 'nuit1');
  passerLaNuit(salle, {}, {});
  jeu.avancer(salle);
  voter(salle, { Cleo: 'Ana', Dan: 'Ana' });
  jeu.avancer(salle);
  assert.equal(salle.joueurs[1].score, jeu.POINTS.bouffon);
});

test('vainqueur : plus de loups, autant de loups que d\'autres, ou plus personne', () => {
  const roles = { a: 'loup', b: 'villageois', c: 'voyante' };
  assert.equal(jeu.vainqueur(roles, []), null);
  assert.equal(jeu.vainqueur(roles, ['a']), 'village');
  assert.equal(jeu.vainqueur(roles, ['b']), 'loups');
  assert.equal(jeu.vainqueur(roles, ['a', 'b', 'c']), 'personne');
});

test('points : les soupçons justes comptent, avec un plafond, pour le village seulement', () => {
  const base = { role: 'villageois', vivant: false, gagnant: 'loups', soupcons: 2, parieGagne: false };
  assert.equal(jeu.pointsDe(base), 100);
  assert.equal(jeu.pointsDe({ ...base, soupcons: 20 }), 300);
  assert.equal(jeu.pointsDe({ ...base, role: 'loup' }), 1500);
  assert.equal(jeu.pointsDe({ ...base, role: 'bouffon' }), 0);
  assert.equal(jeu.pointsDe({ ...base, role: 'bouffon', parieGagne: true }), 1500);
});

test('éliminé : il suit sans pouvoir agir ; un nouveau venu regarde', () => {
  const salle = partie('loup', 'villageois', 'villageois', 'villageois', 'villageois', 'villageois');
  jeu.avancer(salle);
  passerLaNuit(salle, { Ana: 'Bob' });
  jeu.avancer(salle);
  assert.equal(vueDe(salle, 'Bob').ecran, 'elimine');
  assert.equal(jeu.enregistrerReponse(salle, idDe(salle, 'Bob'), { pret: true }), false);
  jeu.avancer(salle);
  assert.equal(viser(salle, 'Bob', 'Ana'), false);
  ajouterJoueur(salle, 'Zoé', 's-Zoé');
  assert.equal(vueDe(salle, 'Zoé').ecran, 'spectateur');
  assert.doesNotMatch(JSON.stringify(vueDe(salle, 'Zoé')), /Loup/);
});

test('fin anticipée : tous ont touché, il reste un instant pour changer d\'avis ; un absent n\'est pas attendu', () => {
  const salle = partie('loup', 'villageois', 'villageois', 'villageois', 'villageois', 'villageois');
  jeu.avancer(salle);
  const prevue = salle.etatMode.finA;
  couper(salle, 'Fred');
  for (const nom of ['Ana', 'Bob', 'Cleo', 'Dan']) viser(salle, nom, 'Eve');
  jeu.verifierFinAnticipee(salle);
  assert.equal(salle.etatMode.finA, prevue);
  viser(salle, 'Eve', null);
  jeu.verifierFinAnticipee(salle);
  assert.ok(salle.etatMode.finA <= Date.now() + jeu.REPENTIR_MS);
  assert.ok(viser(salle, 'Ana', 'Bob'));
});

test('exclure : un loup exclu peut faire gagner le village, une cible exclue est oubliée', () => {
  let salle = partie('villageois', 'loup', 'villageois', 'villageois', 'villageois', 'villageois');
  jeu.avancer(salle);
  exclureJoueur(salle, idDe(salle, 'Bob'));
  assert.equal(salle.etatMode.phase, 'fin');
  assert.equal(salle.etatMode.gagnant, 'village');

  salle = partie('villageois', 'loup', 'villageois', 'villageois', 'villageois', 'villageois');
  jeu.avancer(salle);
  viser(salle, 'Bob', 'Cleo');
  exclureJoueur(salle, idDe(salle, 'Cleo'));
  jeu.avancer(salle);
  jeu.avancer(salle);
  assert.deepEqual(salle.etatMode.evenement.morts, []);
});

test('l\'hôte n\'abrège ni une nuit ni un vote, et une réponse absurde est ignorée', () => {
  const salle = partie('loup', 'villageois', 'villageois', 'villageois', 'villageois', 'villageois');
  assert.equal(jeu.suivant(salle), false);
  jeu.avancer(salle);
  assert.equal(jeu.suivant(salle), false);
  for (const absurde of [null, 'x', 3, {}, { cible: 'inconnu' }, { cible: 4 }, { vu: true }, { cible: idDe(salle, 'Bob') }]) {
    assert.equal(jeu.enregistrerReponse(salle, idDe(salle, 'Bob'), absurde), false, JSON.stringify(absurde));
  }
});
