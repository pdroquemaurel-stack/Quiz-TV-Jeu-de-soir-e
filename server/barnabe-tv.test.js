import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';

// Les scripts de la TV sont des scripts classiques : ils sont lus ici sans navigateur.
const lire = (chemin) => readFileSync(new URL(chemin, import.meta.url), 'utf8');
const contexte = vm.createContext({ document: { querySelectorAll: () => [] }, setTimeout: () => 0, fetch: () => new Promise(() => {}), window: {}, CONTOUR: '#000' });
vm.runInContext(lire('../public/tv/hibou.js'), contexte);
vm.runInContext(lire('../public/tv/barnabe.js'), contexte);
const { HUMEURS_HIBOU, GESTES_HIBOU, JEU_DU_MOMENT, hibouSvg } = vm.runInContext('({ HUMEURS_HIBOU, GESTES_HIBOU, JEU_DU_MOMENT, hibouSvg })', contexte);
const { moments } = JSON.parse(lire('../data/animateur.json'));
const css = lire('../public/tv/hibou.css');

test('Barnabé : chaque moment a une expression et un geste connus', () => {
  for (const moment of Object.keys(moments)) {
    assert.ok(JEU_DU_MOMENT[moment], `${moment} : rien de prévu`);
    const [humeur, geste] = JEU_DU_MOMENT[moment];
    assert.ok(HUMEURS_HIBOU[humeur], `${moment} : expression ${humeur}`);
    if (geste) assert.ok(GESTES_HIBOU.includes(geste), `${moment} : geste ${geste}`);
  }
});

test('Barnabé : chaque geste est animé, et chaque expression se dessine', () => {
  for (const geste of GESTES_HIBOU) assert.ok(css.includes(`.geste-${geste} `), geste);
  for (const humeur of Object.keys(HUMEURS_HIBOU)) assert.doesNotMatch(hibouSvg(humeur), /undefined|NaN/, humeur);
});

test('Barnabé : ses animations ne touchent que transform et opacity (fluidité sur le stick)', () => {
  const images = [...css.matchAll(/@keyframes [\w-]+ \{([\s\S]*?)\n\}/g)].map(([, corps]) => corps).join('\n');
  const proprietes = new Set([...images.matchAll(/([a-z-]+):/g)].map(([, nom]) => nom));
  assert.deepEqual([...proprietes].sort(), ['opacity', 'transform']);
});
