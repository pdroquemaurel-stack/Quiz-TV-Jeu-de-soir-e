// Les dix animaux, un par couleur de joueur (mêmes teintes que theme.css). Chacun a cinq
// humeurs et peut porter un accessoire gagné pendant la soirée (server/accessoires.js). La feuille de style écrite ici transforme toutes les pastilles des jeux en têtes
// d'animaux, sans toucher aux écrans des modes : elle repère la couleur dans leur style.

const CONTOUR = '#1B1035';

const ANIMAUX = [
  { nom: 'Renard', couleur: '#FF7A00' }, { nom: 'Cochon', couleur: '#FF4FA0' },
  { nom: 'Pieuvre', couleur: '#8A4DFF' }, { nom: 'Pingouin', couleur: '#00B4C6' },
  { nom: 'Grenouille', couleur: '#19C37D' }, { nom: 'Dragon', couleur: '#8BC000' },
  { nom: 'Ours', couleur: '#9A5B34' }, { nom: 'Panda', couleur: '#2B3A8F' },
  { nom: 'Lapin', couleur: '#3E9BFF' }, { nom: 'Chat', couleur: '#117777' },
];

// Chaque accessoire : son nom et son dessin, par-dessus la tête (ellipse centrée en 50, 60).
const TRAIT_ACCESSOIRE = `stroke="${CONTOUR}" stroke-width="4" stroke-linejoin="round" stroke-linecap="round"`;
const ACCESSOIRES = {
  noeud: ['Nœud papillon', `<path d="M50 92 32 83v17ZM50 92l18-9v17Z" fill="#FF4F8B" ${TRAIT_ACCESSOIRE}/>`],
  casquette: ['Casquette', `<path d="M22 40q2-24 28-24t28 24Z" fill="#2F6BFF" ${TRAIT_ACCESSOIRE}/><path d="M58 40h36q-2-9-18-10Z" fill="#1E4FD0" ${TRAIT_ACCESSOIRE}/>`],
  fleur: ['Fleur', `<g fill="#fff" ${TRAIT_ACCESSOIRE.replace('"4"', '"3"')}><circle cx="78" cy="22" r="7"/><circle cx="88" cy="30" r="7"/><circle cx="84" cy="41" r="7"/><circle cx="72" cy="41" r="7"/><circle cx="68" cy="30" r="7"/></g><circle cx="78" cy="32" r="6" fill="#FFC01F" stroke="${CONTOUR}" stroke-width="3"/>`],
  couronne: ['Couronne', `<path d="M26 34 22 6 38 20 50 2 62 20 78 6 74 34Z" fill="#FFC01F" ${TRAIT_ACCESSOIRE}/><circle cx="50" cy="25" r="4" fill="#F2353F"/>`],
  bandeau: ['Bandeau', `<path d="M17 42q33-14 66 0l-2-11q-31-12-62 0Z" fill="#F2353F" ${TRAIT_ACCESSOIRE}/><path d="M83 38 99 28 97 44Z" fill="#F2353F" ${TRAIT_ACCESSOIRE}/>`],
  bonnet: ['Bonnet à pompon', `<path d="M20 38q0-28 30-28t30 28Z" fill="#8A4DFF" ${TRAIT_ACCESSOIRE}/><rect x="16" y="32" width="68" height="11" rx="5" fill="#fff" ${TRAIT_ACCESSOIRE}/><circle cx="50" cy="9" r="8" fill="#fff" ${TRAIT_ACCESSOIRE}/>`],
  lunettes: ['Lunettes de soleil', `<path d="M18 44h64l-3 16q-13 8-25-4l-4-5-4 5q-12 12-25 4Z" fill="${CONTOUR}" ${TRAIT_ACCESSOIRE}/><path d="M28 49l7 7M62 49l7 7" stroke="#fff" stroke-width="3" stroke-linecap="round"/>`],
  moustache: ['Moustache', `<path d="M50 70q-10-9-19 1-6 6-13 1 3 13 17 11 11-1 15-9 4 8 15 9 14 2 17-11-7 5-13-1-9-10-19-1Z" fill="${CONTOUR}"/>`],
  chapeau: ['Haut-de-forme', `<path d="M31 32V-2h38v34Z" transform="translate(0 4)" fill="${CONTOUR}"/><rect x="30" y="22" width="40" height="8" fill="#FF4F8B"/><path d="M16 36h68" stroke="${CONTOUR}" stroke-width="9" stroke-linecap="round"/>`],
};

const nomAccessoire = (id) => ACCESSOIRES[id][0];

// { numéro d'animal: accessoire }, reçu du serveur à chaque état.
let tenuesPortees = {};

const nomAnimal = (numero) => ANIMAUX[numero - 1].nom;

// Ce qui distingue chaque silhouette, même sans la couleur : derrière la tête, puis devant.
function traits(numero, couleur) {
  const t = `stroke="${CONTOUR}" stroke-width="4" stroke-linejoin="round" stroke-linecap="round"`;
  const rond = (cx, cy, r, fond) => `<circle cx="${cx}" cy="${cy}" r="${r}" fill="${fond}" ${t}/>`;
  const forme = (d, fond) => `<path d="${d}" fill="${fond}" ${t}/>`;
  const trait = (d) => `<path d="${d}" fill="none" ${t}/>`;
  const oreillesPointues = forme('M16 50 12 6 46 28Z', couleur) + forme('M84 50 88 6 54 28Z', couleur);
  return [
    // Renard : longues oreilles pointues, joues blanches.
    [oreillesPointues, forme('M15 62 40 68 50 90Q24 88 15 62Z', '#fff') + forme('M85 62 60 68 50 90Q76 88 85 62Z', '#fff')],
    // Cochon : oreilles tombantes, groin.
    [forme('M20 44 10 14 42 26Z', couleur) + forme('M80 44 90 14 58 26Z', couleur),
      `<ellipse cx="50" cy="68" rx="17" ry="12" fill="#FFC2DC" ${t}/>${rond(44, 68, 2, CONTOUR)}${rond(56, 68, 2, CONTOUR)}`],
    // Pieuvre : tentacules sous la tête.
    [[18, 34, 50, 66, 82].map((x) => trait(`M${x} 76q-8 14 2 20`).replace('stroke-width="4"', 'stroke-width="7"')).join(''), ''],
    // Pingouin : masque blanc et bec.
    [forme('M16 56 2 78 22 76Z', couleur) + forme('M84 56 98 78 78 76Z', couleur),
      `<path d="M50 38q-12-14-24-4-10 12-2 30 10 22 26 22t26-22q8-18-2-30-12-10-24 4Z" fill="#fff"/>` + forme('M40 64h20L50 76Z', '#FFC01F')],
    // Grenouille : yeux globuleux au sommet.
    [rond(30, 28, 17, couleur) + rond(70, 28, 17, couleur), ''],
    // Dragon : cornes et crête.
    [forme('M24 42 12 6 42 28Z', '#FFC01F') + forme('M76 42 88 6 58 28Z', '#FFC01F') + forme('M40 30 50 10 60 30Z', '#F2353F'), ''],
    // Ours : oreilles rondes, museau clair.
    [rond(22, 30, 15, couleur) + rond(78, 30, 15, couleur), `<ellipse cx="50" cy="70" rx="19" ry="14" fill="#F3D9B8" ${t}/>`],
    // Panda : oreilles et taches noires, tête blanche cerclée de bleu.
    [rond(20, 28, 16, CONTOUR) + rond(80, 28, 16, CONTOUR),
      `<ellipse cx="50" cy="62" rx="30" ry="27" fill="#fff"/><ellipse cx="35" cy="52" rx="10" ry="13" transform="rotate(35 35 52)" fill="${CONTOUR}"/><ellipse cx="65" cy="52" rx="10" ry="13" transform="rotate(-35 65 52)" fill="${CONTOUR}"/>`],
    // Lapin : très grandes oreilles.
    [`<ellipse cx="33" cy="24" rx="11" ry="23" fill="${couleur}" ${t}/><ellipse cx="67" cy="24" rx="11" ry="23" fill="${couleur}" ${t}/>`,
      forme('M45 74h10v10H45Z', '#fff')],
    // Chat : petites oreilles, moustaches.
    [forme('M18 46 22 16 46 30Z', couleur) + forme('M82 46 78 16 54 30Z', couleur),
      trait('M30 68 6 62M30 74 8 78M70 68 94 62M70 74 92 78').replace('stroke-width="4"', 'stroke-width="3"')],
  ][numero - 1];
}

// Les yeux et la bouche. Le pingouin a un bec, le cochon un groin : bouche plus basse ou absente.
function visage(numero, humeur) {
  const t = `stroke="${CONTOUR}" stroke-width="4" fill="none" stroke-linecap="round"`;
  const y = numero === 5 ? 28 : 52;
  const [x1, x2] = numero === 5 ? [30, 70] : [36, 64];
  const oeil = (x) => {
    if (humeur === 'endormi') return `<path d="M${x - 8} ${y}q8 7 16 0" ${t}/>`;
    if (humeur === 'surpris') return `<circle cx="${x}" cy="${y}" r="10" fill="#fff" stroke="${CONTOUR}" stroke-width="3"/><circle cx="${x}" cy="${y}" r="3" fill="${CONTOUR}"/>`;
    if (humeur === 'ravi') return `<circle cx="${x}" cy="${y}" r="9" fill="#fff"/><path d="M${x - 7} ${y + 3}q7-10 14 0" ${t}/>`;
    return `<circle cx="${x}" cy="${y}" r="8" fill="#fff" stroke="${CONTOUR}" stroke-width="3"/><circle cx="${x}" cy="${y + (humeur === 'depite' ? 3 : 1)}" r="4" fill="${CONTOUR}"/>`;
  };
  const sourcils = humeur === 'depite' ? `<path d="M${x1 - 9} ${y - 10}l15-6M${x2 + 9} ${y - 10}l-15-6" ${t}/>` : '';
  const nez = [2, 4].includes(numero) ? '' : `<ellipse cx="50" cy="${numero === 5 ? 56 : 65}" rx="6" ry="4" fill="${CONTOUR}"/>`;
  const yb = numero === 2 || numero === 4 ? 84 : 76;
  const bouche = {
    neutre: `<path d="M41 ${yb}q9 7 18 0" ${t}/>`,
    ravi: `<path d="M38 ${yb - 2}q12 17 24 0Z" fill="#fff" stroke="${CONTOUR}" stroke-width="4" stroke-linejoin="round"/>`,
    depite: `<path d="M41 ${yb + 6}q9-9 18 0" ${t}/>`,
    surpris: `<ellipse cx="50" cy="${yb + 3}" rx="6" ry="7" fill="${CONTOUR}"/>`,
    endormi: `<path d="M45 ${yb + 2}h10" ${t}/>`,
  }[humeur];
  return oeil(x1) + oeil(x2) + sourcils + nez + bouche;
}

// Les tentacules doivent passer derrière la tête : l'ordre est « derrière, tête, devant, visage ».
function animalSvg(numero, humeur = 'neutre', accessoire = tenuesPortees[numero]) {
  const { nom, couleur } = ANIMAUX[numero - 1];
  const [derriere, devant] = traits(numero, couleur);
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100" role="img" aria-label="${nom}">${derriere}`
    + `<ellipse cx="50" cy="60" rx="37" ry="32" fill="${couleur}" stroke="${CONTOUR}" stroke-width="4"/>`
    + `${devant}${visage(numero, humeur)}${ACCESSOIRES[accessoire]?.[1] ?? ''}</svg>`;
}

function adresseAnimal(numero, humeur) {
  return `url("data:image/svg+xml,${encodeURIComponent(animalSvg(numero, humeur))}")`;
}

const feuillePastilles = document.createElement('style');
document.head.append(feuillePastilles);

// Un joueur déconnecté dort. Les autres humeurs sont des classes posées par les écrans.
const SELECTEURS_HUMEURS = { neutre: '', ravi: '.ravi', depite: '.depite', surpris: '.surpris' };

function ecrirePastilles() {
  feuillePastilles.textContent = ANIMAUX.map((_, index) => {
    const numero = index + 1;
    const cible = `[style*="var(--joueur-${numero})"]`;
    const fond = (humeur) => `{background:${adresseAnimal(numero, humeur)} center/contain no-repeat;border:0;border-radius:0}`;
    return Object.entries(SELECTEURS_HUMEURS).map(([humeur, classe]) => `.pastille${classe}${cible}${fond(humeur)}`).join('')
      + `.deconnecte .pastille${cible}${fond('endormi')}`;
  }).join('');
}

// À chaque état reçu. Les têtes de tous les écrans changent d'un coup, sans toucher aux modes.
function habillerAnimaux(tenues = {}) {
  if (JSON.stringify(tenues) === JSON.stringify(tenuesPortees)) return;
  tenuesPortees = tenues;
  ecrirePastilles();
}

ecrirePastilles();
