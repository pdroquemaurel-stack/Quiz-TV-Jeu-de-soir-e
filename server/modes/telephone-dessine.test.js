import test from 'node:test';
import assert from 'node:assert/strict';
import { ajouterJoueur, creerSalle, fermerSalle } from '../salles.js';
import { vueJoueur, vueTv } from '../vues.js';
import * as mode from './telephone-dessine.js';

function partie(t, nombre) {
  const salle = creerSalle('tv');
  t.after(() => fermerSalle(salle));
  for (let i = 0; i < nombre; i++) ajouterJoueur(salle, `J${i}`, `s${i}`);
  salle.mode = 'telephone-dessine';
  salle.etat = 'partie';
  mode.demarrerPartie(salle);
  return salle;
}

const tous = (salle, contenu) => {
  for (const joueur of salle.joueurs) mode.enregistrerReponse(salle, joueur.id, contenu(joueur));
  mode.verifierFinAnticipee(salle);
};
const trait = [{ t: 'trait', c: 1, e: 1, p: [1, 1, 5, 5] }];

test('téléphone dessiné : nombre d\'étapes impair, et personne ne revoit une chaîne', () => {
  assert.deepEqual([[3, 5], [4, 5], [5, 5], [10, 7]].map(([n, l]) => mode.nombreEtapes(n, l)), [3, 3, 5, 7]);
  for (const n of [3, 5, 10]) {
    for (let place = 0; place < n; place++) {
      const vues = Array.from({ length: Math.min(n, 7) }, (_, etape) => mode.chaineDe(place, etape, n));
      assert.equal(new Set(vues).size, vues.length);
      assert.equal(vues[0], place);
    }
  }
});

test('téléphone dessiné : une chaîne complète, film, vote et points', (t) => {
  const salle = partie(t, 3);
  tous(salle, (joueur) => ({ texte: `Phrase de ${joueur.pseudo}` }));
  assert.equal(salle.etatMode.phase, 'dessin');
  // Chacun dessine la phrase d'un autre.
  for (const joueur of salle.joueurs) {
    const vue = vueJoueur(salle, joueur);
    assert.equal(vue.ecran, 'dessiner');
    assert.notEqual(vue.texte, `Phrase de ${joueur.pseudo}`);
    mode.recevoirDirect(salle, joueur.id, { operations: trait });
  }
  tous(salle, () => ({ fini: true }));
  assert.equal(salle.etatMode.phase, 'ecriture');
  const [a] = salle.joueurs;
  assert.equal(vueJoueur(salle, a).ecran, 'deviner');
  assert.equal(mode.recevoirDirect(salle, a.id, { demander: true }).moi.tout.length, 1);
  // Les chaînes ne partent pas à la TV avant le film.
  assert.equal(mode.recevoirDirect(salle, null, { demander: true }), null);
  // Tout le monde retrouve la phrase de départ : chaîne intacte.
  tous(salle, (joueur) => {
    const place = salle.etatMode.attendus.indexOf(joueur.id);
    return { texte: salle.etatMode.chaines[mode.chaineDe(place, 2, 3)][0].texte };
  });
  assert.equal(vueTv(salle).etatMode.phase, 'film');
  for (let i = 0; i < 3; i++) mode.suivant(salle);
  assert.equal(salle.etatMode.phase, 'vote');
  const chaine = salle.etatMode.chaines[0];
  const auteur = salle.joueurs.find((joueur) => joueur.id === chaine[1].auteur);
  assert.equal(mode.enregistrerReponse(salle, auteur.id, { vote: 1 }), false);
  for (const joueur of salle.joueurs) mode.enregistrerReponse(salle, joueur.id, { vote: joueur === auteur ? 0 : 1 });
  mode.verifierFinAnticipee(salle);
  assert.equal(salle.etatMode.phase, 'bilan');
  assert.equal(auteur.score, 2 * mode.POINTS_VOTE + mode.POINTS_INTACT);
});

test('téléphone dessiné : rien rendu → phrase d\'idée, feuille blanche, et le jeu avance', (t) => {
  const salle = partie(t, 4);
  for (let i = 0; i < 3; i++) mode.avancer(salle);
  assert.equal(salle.etatMode.phase, 'film');
  assert.ok(salle.etatMode.chaines.every((chaine) => chaine.length === 3 && chaine.every((maillon) => maillon.absent)));
  // Aucun maillon à élire : le vote est sauté.
  for (let i = 0; i < 3; i++) mode.avancer(salle);
  assert.equal(salle.etatMode.phase, 'bilan');
  assert.ok(salle.joueurs.every((joueur) => joueur.score === 0));
});
