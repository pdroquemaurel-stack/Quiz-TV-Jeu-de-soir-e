import test from 'node:test';
import assert from 'node:assert/strict';
import { ajouterJoueur, creerSalle, fermerSalle } from '../salles.js';
import { vueJoueur, vueTv } from '../vues.js';
import * as jeu from './plus-ou-moins.js';
import { FABRIQUES, creerEquation, mauvaisResultat, tirerEquations } from './equations.js';

// Le calcul, refait à la main : ×, ÷ et % avant + et −.
function calculerTexte(calcul) {
  const pourcent = calcul.match(/^(\d+) % de (\d+)$/);
  if (pourcent) return (pourcent[1] * pourcent[2]) / 100;
  return Function(`return ${calcul.replaceAll('×', '*').replaceAll('÷', '/').replaceAll('−', '-')}`)();
}

test('équations : exactes ou fausses comme annoncé, positives et entières, à tous les niveaux', () => {
  for (const niveau of [1, 2, 3]) {
    for (let i = 0; i < 1500; i++) {
      const exacte = i % 2 === 0;
      const { texte, resultat, exacte: annoncee } = creerEquation(niveau, exacte);
      const [calcul, affiche] = texte.split(' = ');
      const vrai = calculerTexte(calcul);
      assert.equal(String(vrai), resultat, texte);
      assert.equal(annoncee, exacte);
      assert.equal(Number(affiche) === vrai, exacte, texte);
      assert.ok(Number.isInteger(vrai) && vrai > 0 && Number(affiche) > 0, texte);
    }
  }
});

test('équations : les erreurs sont crédibles, jamais loin du compte sans raison', () => {
  for (const fabrique of Object.values(FABRIQUES).flat()) {
    for (let i = 0; i < 200; i++) {
      const operation = fabrique();
      const faux = mauvaisResultat(operation);
      const chiffres = [...String(operation.resultat)].sort().join();
      const connue = operation.pieges.includes(faux) || Math.abs(faux - operation.resultat) <= 10 || ([...String(faux)].sort().join() === chiffres && Math.abs(faux - operation.resultat) <= 27);
      assert.ok(connue, `${operation.calcul} = ${faux}`);
    }
  }
});

test('équations : moitié exactes, sans deux fois le même calcul, du facile au difficile', () => {
  const equations = tirerEquations(24, [1, 2, 3]);
  assert.equal(equations.filter(({ exacte }) => exacte).length, 12);
  assert.equal(new Set(equations.map(({ texte }) => texte.split(' = ')[0])).size, 24);
  assert.deepEqual(equations.map(({ niveau }) => niveau), Array.from({ length: 24 }, (_, i) => 1 + Math.floor(i / 8)));
});

test('valeurs : des paires assez éloignées, sans élément répété, et la bonne réponse', () => {
  const series = jeu.banquePlusOuMoins();
  for (let i = 0; i < 40; i++) {
    const questions = jeu.tirerValeurs(25);
    assert.equal(questions.length, 25);
    const noms = questions.flatMap(({ a, b }) => [a.nom, b.nom]);
    assert.equal(new Set(noms).size, 50);
    for (const { id, a, b, bonne } of questions) {
      const serie = series.find((autre) => id.startsWith(`${autre.id}:`));
      const valeurDe = (nom) => serie.elements.find((element) => element.nom === nom);
      assert.ok(jeu.assezLoin(serie, valeurDe(a.nom), valeurDe(b.nom)), id);
      assert.equal(bonne, valeurDe(b.nom).valeur > valeurDe(a.nom).valeur ? 0 : 1);
    }
  }
});

test('variantes : que des valeurs, que des équations, ou moitié-moitié', () => {
  const types = (variante) => jeu.tirerQuestions({ longueur: 10, variante, niveaux: [1] }).map(({ type }) => type);
  assert.equal(types('valeurs').filter((type) => type === 'valeurs').length, 10);
  assert.equal(types('equations').filter((type) => type === 'equation').length, 10);
  assert.equal(types('melange').filter((type) => type === 'equation').length, 5);
});

test('réglages : variante connue, au moins un niveau, longueur et temps proposés', () => {
  const base = jeu.reglagesParDefaut();
  assert.deepEqual(jeu.validerReglages(base), base);
  assert.equal(jeu.validerReglages({ ...base, variante: 'toString' }), null);
  assert.equal(jeu.validerReglages({ ...base, niveaux: [] }), null);
  assert.equal(jeu.validerReglages({ ...base, niveaux: [2, 9] }), null);
  assert.equal(jeu.validerReglages({ ...base, temps: 3 }), null);
  assert.equal(jeu.validerReglages(null), null);
});

test('points : tout de suite le maximum, à la fin presque rien, une série rapporte plus', () => {
  assert.equal(jeu.pointsDe(1000, 8000, 1), 1000);
  assert.ok(jeu.pointsDe(4000, 8000, 1) < 500);
  assert.equal(jeu.pointsDe(8000, 8000, 1), 10);
  assert.equal(jeu.pointsDe(8000, 8000, 9), 15);
  assert.equal(jeu.pointsDe(1000, 8000, 3), 1200);
  assert.equal(jeu.pointsDe(1000, 8000, 20), 1500);
});

test('partie : la valeur cachée et la bonne réponse n\'arrivent qu\'à la révélation', (t) => {
  t.mock.timers.enable({ apis: ['Date'], now: 1_000_000 });
  const salle = creerSalle('tv');
  t.after(() => fermerSalle(salle));
  for (const pseudo of ['A', 'B']) ajouterJoueur(salle, pseudo, `s${pseudo}`);
  Object.assign(salle, { mode: 'plus-ou-moins', etat: 'partie', reglagesMode: { 'plus-ou-moins': { ...jeu.reglagesParDefaut(), variante: 'valeurs' } } });
  jeu.demarrerPartie(salle);
  const [a, b] = salle.joueurs;
  const { bonne, valeurB } = salle.etatMode.questions[0];
  for (const vue of [vueTv(salle).etatMode, vueJoueur(salle, a)]) {
    assert.equal('bonne' in vue || 'valeurB' in vue, false);
    assert.equal(JSON.stringify(vue.b).includes('valeur'), false);
  }
  assert.equal(jeu.enregistrerReponse(salle, a.id, { choix: 2 }), false);
  t.mock.timers.tick(1000);
  assert.equal(jeu.enregistrerReponse(salle, a.id, { choix: bonne }), true);
  assert.equal(jeu.enregistrerReponse(salle, a.id, { choix: 1 - bonne }), false);
  jeu.enregistrerReponse(salle, b.id, { choix: 1 - bonne });
  jeu.verifierFinAnticipee(salle);
  assert.equal(vueTv(salle).etatMode.valeurB, valeurB);
  assert.deepEqual([a.score, b.score], [1000, 0]);
  assert.deepEqual(vueTv(salle).etatMode.justes, [a.id]);
});
