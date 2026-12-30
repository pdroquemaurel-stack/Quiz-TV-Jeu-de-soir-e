import { afterEach, beforeEach, mock, test } from 'node:test';
import assert from 'node:assert/strict';
import { attribuerTitres } from './aventure.js';
import {
  basculerExclusion, candidatsRoue, lancerAvecAnnonce, marquerPret,
  relancerRoue, retenirAnnonce, tournerRoue, DUREE_ROUE_MS,
} from './annonce.js';
import {
  ajouterJoueur, avancerAnnonce, changerFormat, choisirAnimal, choisirMode, reglerMode, configurerFormat, creerSalle, demarrerPartie, fermerSalle, nouvelleAventure,
  ouvrirCeremonie, passerApresPodium, salles, synchroniserMinuteur, terminerPartie, validerFormat,
} from './salles.js';
import { passerAuPodium } from './medailles.js';
import { modes } from './modes/index.js';
import { etapeCourante, vueJoueur, vueTv } from './vues.js';

beforeEach(() => mock.timers.enable({ apis: ['setTimeout', 'Date'] }));
afterEach(() => {
  for (const salle of Object.values(salles)) fermerSalle(salle);
  mock.timers.reset();
});

function sallePrete(nombre = 4) {
  const salle = creerSalle('tv');
  const joueurs = Array.from({ length: nombre }, (_, i) => ajouterJoueur(salle, `J${i + 1}`, `s${i}`).joueur);
  return { salle, joueurs };
}

test('une médaille vaut toujours le même nombre de points, où que l\'on soit sur la carte', () => {
  const { salle, joueurs: [a, b, c] } = sallePrete(3);
  salle.format = { type: 'aventure', jeux: 5, duree: 'moyenne' };
  Object.assign(a, { score: 30 });
  Object.assign(b, { score: 20 });
  Object.assign(c, { score: 0 });
  for (let partie = 1; partie <= 3; partie++) {
    passerAuPodium(salle);
    assert.deepEqual([a.pointsGlobaux, b.pointsGlobaux, c.pointsGlobaux], [15 * partie, 12 * partie, 0]);
  }
});

test('la roue tire un jeu jouable, pas décoché, et sans répétition', () => {
  const { salle } = sallePrete(2);
  assert.equal(tournerRoue(salle), false, 'format pas encore validé');
  validerFormat(salle);
  const tous = candidatsRoue(salle);
  assert.ok(!tous.includes('undercover'), '4 joueurs minimum');
  basculerExclusion(salle, 'quiz');
  assert.ok(!candidatsRoue(salle).includes('quiz'));
  assert.ok(tournerRoue(salle));
  assert.equal(salle.etat, 'annonce');
  assert.notEqual(salle.mode, 'quiz');
  assert.ok(salle.annonce.quartiers.includes(salle.mode));
  assert.equal(salle.annonce.quartiers.length, 6);
  assert.equal(new Set(salle.annonce.quartiers).size, 6);
});

test('de 1 à 10 joueurs, ni la roue ni l\'hôte ne peuvent prendre un jeu sans assez de joueurs', () => {
  for (let nombre = 1; nombre <= 10; nombre++) {
    const { salle, joueurs } = sallePrete(nombre);
    validerFormat(salle);
    const interdits = Object.values(modes).filter((mode) => mode.joueursMin > nombre).map((mode) => mode.id);

    // Même quand presque tout a déjà été joué, la roue ne montre et ne tire que des jeux jouables.
    for (const joues of [[], Object.keys(modes)]) {
      for (let essai = 0; essai < 30; essai++) {
        Object.assign(salle, { etat: 'lobby', annonce: null, roue: { exclus: [], joues: [...joues], refusUtilise: false } });
        assert.ok(tournerRoue(salle));
        for (const id of salle.annonce.quartiers) assert.ok(!interdits.includes(id), `${id} sur la roue à ${nombre}`);
        if (relancerRoue(salle)) for (const id of salle.annonce.quartiers) assert.ok(!interdits.includes(id), `${id} après « Autre jeu » à ${nombre}`);
        assert.ok(!interdits.includes(salle.mode));
      }
    }

    for (const etat of ['lobby', 'tableau']) {
      for (const id of interdits) {
        Object.assign(salle, { etat, annonce: null, mode: 'cherche-trouve' });
        assert.equal(choisirMode(salle, id), false, `${id} choisi à ${nombre}`);
        const vignette = vueJoueur(salle, joueurs[0]).modes.find((mode) => mode.id === id);
        assert.equal(vignette.disponible, false);
        // Choisi quand on était plus nombreux : le lancement est refusé aussi.
        salle.mode = id;
        assert.equal(lancerAvecAnnonce(salle), false, `${id} lancé à ${nombre}`);
        assert.equal(salle.etat, etat);
      }
    }
    fermerSalle(salle);
  }
});

test('un joueur part pendant l\'annonce : le jeu ne démarre pas sans lui', () => {
  const { salle, joueurs } = sallePrete(4);
  validerFormat(salle);
  assert.ok(choisirMode(salle, 'undercover'));
  assert.ok(lancerAvecAnnonce(salle));
  joueurs[3].connecte = false;
  avancerAnnonce(salle);
  assert.equal(salle.etat, 'lobby');
});

test('quand tous les jeux ont été joués, la roue repart pour un tour', () => {
  const { salle } = sallePrete(2);
  salle.roue.joues = candidatsRoue(salle);
  assert.ok(candidatsRoue(salle).length > 0);
  assert.deepEqual(salle.roue.joues, []);
});

test('« Autre jeu » : une seule fois', () => {
  const { salle } = sallePrete();
  validerFormat(salle);
  tournerRoue(salle);
  const premier = salle.mode;
  assert.ok(relancerRoue(salle));
  assert.notEqual(salle.mode, premier);
  assert.equal(salle.annonce.retour, 'lobby');
  assert.equal(relancerRoue(salle), false);
});

test('roue, explication puis jeu, au rythme du serveur', () => {
  const { salle } = sallePrete();
  validerFormat(salle);
  tournerRoue(salle);
  const etapeRoue = etapeCourante(salle);
  synchroniserMinuteur(salle, (s) => synchroniserMinuteur(s, () => {}));
  mock.timers.tick(DUREE_ROUE_MS);
  assert.equal(salle.annonce.etape, 'explication');
  assert.notEqual(etapeCourante(salle), etapeRoue);
  mock.timers.tick(30000);
  assert.equal(salle.etat, 'partie');
  assert.equal(salle.annonce, null);
});

test('« Prêt ! » de tous les connectés démarre le jeu ; un jeu déjà expliqué démarre tout de suite', () => {
  const { salle, joueurs: [a, b] } = sallePrete(2);
  validerFormat(salle);
  assert.ok(lancerAvecAnnonce(salle));
  assert.equal(salle.etat, 'annonce');
  assert.equal(vueJoueur(salle, a).ecran, 'avant_jeu');
  assert.ok(marquerPret(salle, a.id));
  assert.equal(marquerPret(salle, a.id), false);
  assert.ok(marquerPret(salle, b.id));
  assert.equal(salle.etat, 'partie');

  salle.etat = 'tableau';
  assert.ok(lancerAvecAnnonce(salle));
  assert.equal(salle.etat, 'partie');
});

test('s\'il n\'y a plus assez de joueurs à la fin de l\'annonce, on revient en arrière', () => {
  const { salle, joueurs: [, b] } = sallePrete(2);
  validerFormat(salle);
  lancerAvecAnnonce(salle);
  b.connecte = false;
  synchroniserMinuteur(salle, () => {});
  mock.timers.tick(30000);
  assert.equal(salle.etat, 'lobby');
  assert.equal(salle.annonce, null);
});

test('animal : un libre seulement, en salle d\'attente', () => {
  const { salle, joueurs: [a, b] } = sallePrete(2);
  assert.equal(choisirAnimal(salle, a, b.couleur), false);
  assert.equal(choisirAnimal(salle, a, 11), false);
  assert.ok(choisirAnimal(salle, a, 8));
  assert.equal(a.couleur, 8);
  salle.etat = 'partie';
  assert.equal(choisirAnimal(salle, a, 9), false);
});

test('animal : figé au choix du format, sauf un seul choix pour qui n\'en a pas fait', () => {
  const salle = creerSalle();
  const [hote, choisi, indecis] = ['Hote', 'Choisi', 'Indecis'].map((pseudo) => ajouterJoueur(salle, pseudo, `s-${pseudo}`).joueur);
  assert.ok(choisirAnimal(salle, choisi, 8));
  assert.ok(choisirAnimal(salle, choisi, 9));
  validerFormat(salle);
  assert.equal(choisirAnimal(salle, hote, 10), false);
  assert.equal(choisirAnimal(salle, choisi, 10), false);
  assert.equal(vueJoueur(salle, choisi).peutChoisirAnimal, false);
  assert.equal(vueJoueur(salle, indecis).peutChoisirAnimal, true);
  assert.ok(choisirAnimal(salle, indecis, 10));
  assert.equal(choisirAnimal(salle, indecis, 7), false);

  const { joueur: tardif } = ajouterJoueur(salle, 'Tardif', 's-tardif');
  assert.equal(vueJoueur(salle, tardif).peutChoisirAnimal, true);
  demarrerPartie(salle);
  // De retour au choix du format en cours de soirée, personne ne change d'animal.
  salle.etat = 'tableau';
  assert.ok(changerFormat(salle));
  for (const joueur of salle.joueurs) assert.equal(choisirAnimal(salle, joueur, 7), false);
  fermerSalle(salle);
});

test('cérémonie : un titre différent pour chacun, puis tout repart de zéro', () => {
  const { salle, joueurs } = sallePrete(10);
  salle.etat = 'tableau';
  assert.equal(ouvrirCeremonie(salle), false, 'personne n\'a de point');
  joueurs.forEach((joueur, i) => { joueur.score = i; });
  passerAuPodium(salle);
  salle.etat = 'tableau';
  assert.ok(ouvrirCeremonie(salle));
  assert.equal(salle.grandGagnantId, joueurs[9].id);
  const titres = vueTv(salle).titres;
  assert.equal(new Set(Object.values(titres).map((t) => t.titre)).size, 10);
  assert.deepEqual(vueJoueur(salle, joueurs[0]).titre, titres[joueurs[0].id]);
  assert.deepEqual(attribuerTitres([]), {});

  nouvelleAventure(salle);
  assert.ok(joueurs.every((j) => j.stats === undefined && j.pointsGlobaux === 0));
});

test('après n\'importe quel jeu, la roue peut en tirer un autre : les vues tiennent', () => {
  for (const joue of Object.keys(modes)) {
    const { salle, joueurs } = sallePrete();
    validerFormat(salle);
    salle.mode = joue;
    demarrerPartie(salle);
    terminerPartie(salle);
    vueTv(salle);
    passerApresPodium(salle);
    for (const suivant of Object.keys(modes)) {
      salle.mode = suivant;
      assert.doesNotThrow(() => [vueTv(salle), ...joueurs.map((j) => vueJoueur(salle, j))], `${joue} puis ${suivant}`);
    }
    fermerSalle(salle);
  }
});

test('la vue de la TV n\'emporte pas la clé des joueurs pendant l\'annonce', () => {
  const { salle } = sallePrete();
  configurerFormat(salle, { type: 'aventure', jeux: 5 });
  validerFormat(salle);
  tournerRoue(salle);
  assert.ok(!JSON.stringify(vueTv(salle)).includes('"cle"'));
});

test('après la roue, les options se voient et se changent avant le jeu, même déjà expliqué', () => {
  const { salle } = sallePrete(2);
  configurerFormat(salle, { type: 'aventure', jeux: 3, duree: 'courte' });
  validerFormat(salle);
  salle.modesExpliques = Object.keys(modes);
  salle.roue.exclus = Object.keys(modes).filter((id) => id !== 'quiz');
  tournerRoue(salle);
  mock.timers.tick(DUREE_ROUE_MS);
  synchroniserMinuteur(salle, () => {});
  avancerAnnonce(salle);
  assert.equal(salle.annonce.etape, 'explication');
  assert.equal(vueTv(salle).reglages.valeurs.longueur, 5);

  assert.ok(retenirAnnonce(salle, true));
  assert.equal(vueTv(salle).annonceVue.tempsRestantMs, null);
  assert.ok(reglerMode(salle, { ...vueTv(salle).reglages.valeurs, longueur: 15 }));
  assert.equal(vueTv(salle).reglages.valeurs.longueur, 15, 'le choix de l\'hôte n\'est pas écrasé');
  for (const joueur of salle.joueurs) marquerPret(salle, joueur.id);
  assert.equal(salle.etat, 'annonce', 'retenu : le jeu ne démarre pas');
  retenirAnnonce(salle, false);
  assert.equal(salle.etat, 'partie');
});
