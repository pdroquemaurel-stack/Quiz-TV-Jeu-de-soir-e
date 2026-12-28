// Les dix animaux, un par couleur de joueur (mêmes teintes que theme.css). Chacun a trois
// humeurs. La feuille de style écrite ici transforme toutes les pastilles des jeux en têtes
// d'animaux, sans toucher aux écrans des modes : elle repère la couleur dans leur style.

const CONTOUR = '#1B1035';

const ANIMAUX = [
  { nom: 'Renard', couleur: '#FF7A00' }, { nom: 'Cochon', couleur: '#FF4FA0' },
  { nom: 'Pieuvre', couleur: '#8A4DFF' }, { nom: 'Pingouin', couleur: '#00B4C6' },
  { nom: 'Grenouille', couleur: '#19C37D' }, { nom: 'Dragon', couleur: '#8BC000' },
  { nom: 'Ours', couleur: '#9A5B34' }, { nom: 'Panda', couleur: '#2B3A8F' },
  { nom: 'Lapin', couleur: '#3E9BFF' }, { nom: 'Chat', couleur: '#117777' },
];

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
  }[humeur];
  return oeil(x1) + oeil(x2) + sourcils + nez + bouche;
}

// Les tentacules doivent passer derrière la tête : l'ordre est « derrière, tête, devant, visage ».
function animalSvg(numero, humeur = 'neutre') {
  const { nom, couleur } = ANIMAUX[numero - 1];
  const [derriere, devant] = traits(numero, couleur);
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100" role="img" aria-label="${nom}">${derriere}`
    + `<ellipse cx="50" cy="60" rx="37" ry="32" fill="${couleur}" stroke="${CONTOUR}" stroke-width="4"/>`
    + `${devant}${visage(numero, humeur)}</svg>`;
}

function adresseAnimal(numero, humeur) {
  return `url("data:image/svg+xml,${encodeURIComponent(animalSvg(numero, humeur))}")`;
}

function styleDesPastilles() {
  const regles = ANIMAUX.map((_, index) => {
    const numero = index + 1;
    return ['neutre', 'ravi', 'depite'].map((humeur) => {
      const classe = humeur === 'neutre' ? '' : `.${humeur}`;
      return `.pastille${classe}[style*="var(--joueur-${numero})"]{background:${adresseAnimal(numero, humeur)} center/contain no-repeat;border:0;border-radius:0}`;
    }).join('');
  });
  const style = document.createElement('style');
  style.textContent = regles.join('');
  document.head.append(style);
}

styleDesPastilles();
