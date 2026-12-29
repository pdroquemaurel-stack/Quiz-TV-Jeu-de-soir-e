import { afterEach, test } from 'node:test';
import assert from 'node:assert/strict';
import { modes } from './modes/index.js';
import {
  ajouterJoueur, creerSalle, demarrerPartie, estExclu, exclureJoueur, exclusionTermine, fermerSalle, mettreEnPause, ouvrirCeremonie,
  passerApresPodium, reprendrePartie, salles, terminerPartie,
} from './salles.js';
import { vueJoueur, vueTv } from './vues.js';

const PSEUDOS = ['Hôte', 'Ana', 'Bob', 'Cleo', 'Dan', 'Eve', 'Fred', 'Gus', 'Hana', 'Ivo'];

afterEach(() => { for (const salle of Object.values(salles)) fermerSalle(salle); });

function salleAvec(nombre, mode = 'quiz') {
  const salle = creerSalle('tv');
  PSEUDOS.slice(0, nombre).forEach((pseudo, i) => { ajouterJoueur(salle, pseudo, `s${i}`).joueur.arriveeA = i; });
  salle.mode = mode;
  salle.formatValide = true;
  return salle;
}

const idDe = (salle, pseudo) => salle.joueurs.find((joueur) => joueur.pseudo === pseudo).id;
const presents = (salle) => salle.joueurs.filter((joueur) => !joueur.exclu).length;

function lancer(salle, reglages) {
  if (reglages) salle.reglagesMode[salle.mode] = reglages;
  demarrerPartie(salle);
  return salle.etatMode;
}

function verifierVues(salle) {
  vueTv(salle);
  for (const joueur of salle.joueurs.filter((j) => j.connecte)) vueJoueur(salle, joueur);
}

test('en salle d\'attente, le joueur exclu quitte la salle et son ancien téléphone est reconnu', () => {
  const salle = salleAvec(3);
  const { id, cle } = salle.joueurs[1];
  assert.deepEqual(exclureJoueur(salle, id), { socketId: 's1' });
  assert.deepEqual(salle.joueurs.map((joueur) => joueur.pseudo), ['Hôte', 'Bob']);
  assert.equal(estExclu(salle, id, cle), true);
  assert.equal(estExclu(salle, id, 'autre clé'), false);
  assert.equal(JSON.stringify(vueTv(salle)).includes(cle), false);
});

test('l\'hôte ne s\'exclut pas, et un id inconnu ou déjà exclu est ignoré', () => {
  const salle = salleAvec(4);
  lancer(salle);
  const id = idDe(salle, 'Ana');
  assert.equal(exclureJoueur(salle, salle.hoteId), null);
  assert.equal(exclureJoueur(salle, 'inconnu'), null);
  assert.ok(exclureJoueur(salle, id));
  assert.equal(exclureJoueur(salle, id), null);
});

test('pendant une partie, le joueur exclu sort du classement, et peut revenir avec le même pseudo, à zéro', () => {
  const salle = salleAvec(4);
  lancer(salle);
  const id = idDe(salle, 'Ana');
  salle.joueurs[1].score = 900;
  salle.joueurs[1].pointsGlobaux = 15;
  exclureJoueur(salle, id);
  assert.equal(vueJoueur(salle, salle.joueurs[0]).joueursSalle.some((joueur) => joueur.id === id), false);
  const { joueur } = ajouterJoueur(salle, 'Ana', 's9');
  assert.notEqual(joueur.id, id);
  assert.deepEqual([joueur.score, joueur.pointsGlobaux], [0, 0]);
  terminerPartie(salle);
  assert.equal(salle.joueurs.some((j) => j.id === id), false);
  assert.equal(vueTv(salle).etatMode.classement.length, 4);
});

test('seul l\'hôte reçoit la liste des joueurs à exclure', () => {
  const salle = salleAvec(3);
  assert.deepEqual(vueJoueur(salle, salle.joueurs[0]).joueursSalle.map((joueur) => joueur.pseudo), ['Ana', 'Bob']);
  assert.equal(vueJoueur(salle, salle.joueurs[1]).joueursSalle, undefined);
});

test('à la cérémonie, exclure le grand gagnant fait passer le titre au suivant', () => {
  const salle = salleAvec(3);
  salle.etat = 'tableau';
  salle.joueurs[1].pointsGlobaux = 30;
  salle.joueurs[2].pointsGlobaux = 20;
  ouvrirCeremonie(salle);
  exclureJoueur(salle, idDe(salle, 'Ana'));
  assert.equal(salle.grandGagnantId, idDe(salle, 'Bob'));
  verifierVues(salle);
});

test('au podium puis au tableau, une exclusion ne casse aucune vue', () => {
  const salle = salleAvec(4, 'qui-de-nous');
  lancer(salle);
  salle.etatMode.votesRecus = { [idDe(salle, 'Ana')]: 3 };
  terminerPartie(salle);
  exclureJoueur(salle, idDe(salle, 'Ana'));
  verifierVues(salle);
  assert.deepEqual(vueTv(salle).etatMode.plusDesignes, []);
  passerApresPodium(salle);
  exclureJoueur(salle, idDe(salle, 'Bob'));
  verifierVues(salle);
});

test('pendant une pause, le jeu ne bouge qu\'à la reprise', () => {
  const salle = salleAvec(4, 'qui-suis-je');
  const etatMode = lancer(salle);
  const actif = etatMode.tours[0];
  if (actif === salle.hoteId) salle.hoteId = salle.joueurs.find((joueur) => joueur.id !== actif).id;
  mettreEnPause(salle);
  exclureJoueur(salle, actif);
  assert.equal(etatMode.indexTour, 0);
  verifierVues(salle);
  reprendrePartie(salle);
  assert.notEqual(etatMode.tours[etatMode.indexTour], actif);
});

// Pour chaque mode : on exclut un joueur après l'autre. La partie tient jusqu'au minimum, puis
// l'exclusion de trop mène au podium.
for (const [id, mode] of Object.entries(modes)) {
  test(`${id} : la partie continue jusqu'au minimum de ${mode.joueursMin}, puis podium`, () => {
    const salle = salleAvec(mode.joueursMin + 2, id);
    lancer(salle);
    while (presents(salle) > mode.joueursMin) {
      assert.equal(exclusionTermine(salle), false);
      exclureJoueur(salle, salle.joueurs.find((joueur) => !joueur.exclu && joueur.id !== salle.hoteId).id);
      if (salle.etat !== 'partie') break;
      verifierVues(salle);
    }
    if (salle.etat === 'partie' && mode.joueursMin > 1) {
      assert.equal(exclusionTermine(salle), true);
      exclureJoueur(salle, salle.joueurs.find((joueur) => !joueur.exclu && joueur.id !== salle.hoteId).id);
      assert.equal(salle.etat, 'podium');
      verifierVues(salle);
    }
  });
}

// Le dernier attendu : tous les autres ont répondu, l'hôte l'exclut, la révélation arrive.
test('quiz : exclure le dernier joueur attendu révèle la réponse', () => {
  const salle = salleAvec(3);
  lancer(salle);
  while (salle.etatMode.phase !== 'question') modes.quiz.avancer(salle);
  for (const pseudo of ['Hôte', 'Ana']) modes.quiz.enregistrerReponse(salle, idDe(salle, pseudo), 0);
  exclureJoueur(salle, idDe(salle, 'Bob'));
  assert.equal(salle.etatMode.phase, 'revelation');
});

// ---------- Joueurs clés ----------

const autreQue = (salle, id) => salle.joueurs.find((joueur) => joueur.id !== id).id;

test('blind test : exclure le maître pendant l\'écoute révèle la chanson', () => {
  for (const format of ['classique', 'mix']) {
    const salle = salleAvec(4, 'blind-test');
    const etatMode = lancer(salle, { ...modes['blind-test'].reglagesParDefaut(), format });
    const maitre = etatMode.maitres[0];
    salle.hoteId = autreQue(salle, maitre);
    if (format === 'mix') etatMode.chargement.delaiEcoule = true;
    modes['blind-test'].enregistrerReponse(salle, maitre, { lancer: true });
    assert.equal(etatMode.phase, 'ecoute');
    exclureJoueur(salle, maitre);
    assert.equal(etatMode.phase, 'revelation');
    verifierVues(salle);
    assert.equal(modes['blind-test'].suivant(salle), true);
  }
});

test('chapeau : le tour de l\'exclu s\'arrête et les équipes sont rééquilibrées', () => {
  const salle = salleAvec(6, 'chapeau');
  const etatMode = lancer(salle, { ...modes.chapeau.reglagesParDefaut(), mots: 'hasard' });
  modes.chapeau.suivant(salle);
  salle.hoteId = etatMode.equipes[1 - etatMode.equipeActive][0];
  modes.chapeau.enregistrerReponse(salle, etatMode.actif, { partir: true });
  exclureJoueur(salle, etatMode.actif);
  assert.equal(etatMode.phase, 'bilan');
  exclureJoueur(salle, etatMode.equipes[etatMode.equipeActive][0]);
  modes.chapeau.suivant(salle);
  assert.equal(etatMode.phase, 'preparation');
  assert.deepEqual(etatMode.equipes.map((equipe) => equipe.length), [2, 2]);
});

test('menteur : l\'exclu part avec ses dés et tout le monde relance', () => {
  const salle = salleAvec(4, 'menteur');
  const etatMode = lancer(salle);
  const { tour, manche } = etatMode;
  salle.hoteId = autreQue(salle, tour);
  exclureJoueur(salle, tour);
  assert.equal(etatMode.manche, manche + 1);
  assert.equal(etatMode.enchere, null);
  assert.equal(Object.keys(etatMode.des).length, 3);
  assert.notEqual(etatMode.tour, tour);
});

test('défi des enchères : l\'enchère repart à 1, et un défi adjugé est abandonné sans points', () => {
  const salle = salleAvec(5, 'defi-encheres');
  const etatMode = lancer(salle);
  let { auteur } = etatMode;
  salle.hoteId = autreQue(salle, auteur);
  etatMode.enchere = 7;
  exclureJoueur(salle, auteur);
  assert.equal(etatMode.enchere, 1);
  assert.notEqual(etatMode.auteur, auteur);
  modes['defi-encheres'].avancer(salle);
  ({ auteur } = etatMode);
  if (auteur === salle.hoteId) salle.hoteId = etatMode.arbitre;
  exclureJoueur(salle, auteur);
  assert.equal(etatMode.indexQuestion, 1);
  assert.ok(salle.joueurs.every((joueur) => joueur.score === 0));
});

test('undercover : exclure le dernier infiltré fait gagner les civils, exclure un civil fait revoter', () => {
  const salle = salleAvec(5, 'undercover');
  const etatMode = lancer(salle);
  const avecRole = (role) => Object.keys(etatMode.roles).filter((id) => etatMode.roles[id] === role && !etatMode.elimines.includes(id));
  modes.undercover.suivant(salle);
  assert.equal(etatMode.phase, 'vote');
  const [hote, civil] = avecRole('civil');
  salle.hoteId = hote;
  modes.undercover.enregistrerReponse(salle, hote, civil);
  exclureJoueur(salle, civil);
  assert.equal(etatMode.phase, 'vote');
  assert.deepEqual(etatMode.reponses, {});
  exclureJoueur(salle, avecRole('undercover')[0]);
  assert.equal(etatMode.phase, 'vote');
  exclureJoueur(salle, avecRole('mister_white')[0]);
  assert.equal(salle.etat, 'podium', 'il ne reste que 2 joueurs');
});

test('deux vérités : le passage de l\'exclu est sauté', () => {
  const salle = salleAvec(4, 'deux-verites');
  const etatMode = lancer(salle);
  for (const joueur of salle.joueurs) {
    modes['deux-verites'].enregistrerReponse(salle, joueur.id, { phrases: ['Un', 'Deux', 'Trois'], mensonge: 0 });
  }
  modes['deux-verites'].verifierFinAnticipee(salle);
  const { auteur } = etatMode.passages[0];
  salle.hoteId = autreQue(salle, auteur);
  exclureJoueur(salle, auteur);
  assert.equal(etatMode.phase, 'vote');
  assert.equal(etatMode.indexPassage, 1);
});

test('mot interdit : le censeur exclu disparaît, l\'orateur exclu laisse sa place', () => {
  const salle = salleAvec(6, 'mot-interdit');
  const etatMode = lancer(salle);
  const { censeur } = etatMode;
  salle.hoteId = salle.joueurs.find((joueur) => ![censeur, etatMode.orateur].includes(joueur.id)).id;
  exclureJoueur(salle, censeur);
  assert.equal(etatMode.censeur, null);
  const { orateur } = etatMode;
  exclureJoueur(salle, orateur);
  assert.notEqual(etatMode.orateur, orateur);
});

test('qui de nous : on ne vote plus pour l\'exclu, et ses électeurs revotent', () => {
  const salle = salleAvec(5, 'qui-de-nous');
  const etatMode = lancer(salle);
  const ana = idDe(salle, 'Ana');
  modes['qui-de-nous'].enregistrerReponse(salle, idDe(salle, 'Bob'), ana);
  modes['qui-de-nous'].enregistrerReponse(salle, idDe(salle, 'Cleo'), salle.hoteId);
  exclureJoueur(salle, ana);
  assert.deepEqual(Object.keys(etatMode.reponses), [idDe(salle, 'Cleo')]);
  assert.equal(modes['qui-de-nous'].enregistrerReponse(salle, idDe(salle, 'Bob'), ana), false);
});
