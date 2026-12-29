// Construit les scènes de Cherche & trouve (docs/modes/cherche-trouve.md) : une image SVG par scène
// dans public/cherche-trouve/ et le catalogue data/cherche-trouve.json (les positions des détails,
// connues du serveur seul). Le tirage est fixé par une graine : relancer redonne les mêmes scènes.
//   node scripts/construire-cherche-trouve.js
import { mkdirSync, writeFileSync } from 'node:fs';
import { fileURLToPath, pathToFileURL } from 'node:url';

export const LARGEUR = 3600;
export const HAUTEUR = 2400;
const CASE = 100;
const TAILLE_EMOJI = 64;
const TAILLE_ACCESSOIRE = 34;
const DETAILS_PAR_SCENE = 10;
const LEURRES_PAR_DETAIL = 4;
// Part des cases restantes occupées par des figurants.
const REMPLISSAGE = 0.62;
const POLICE = 'Apple Color Emoji, Segoe UI Emoji, Noto Color Emoji, sans-serif';

const ACCESSOIRES = {
  '👑': 'une couronne',
  '🎩': 'un chapeau haut-de-forme',
  '🕶️': 'des lunettes de soleil',
  '🎈': 'un ballon',
  '🌂': 'un parapluie',
  '🎀': 'un nœud',
  '🧢': 'une casquette',
  '🍦': 'une glace',
  '⭐': 'une étoile',
  '🌸': 'une fleur',
};

// Chaque thème : le fond, les bases (qui peuvent porter un accessoire) et des figurants sans accessoire.
export const THEMES = [
  {
    id: 'plage',
    nom: 'La plage',
    graine: 11,
    bases: {
      '🦀': 'le crabe', '🐙': 'la pieuvre', '🐶': 'le chien', '🐱': 'le chat', '🦩': 'le flamant rose',
      '🐬': 'le dauphin', '🧒': 'l’enfant', '👵': 'la mamie', '🦭': 'le phoque', '🐢': 'la tortue',
    },
    figurants: ['🏄', '🏊', '🐚', '🐠', '⛱️', '🏐', '🌴', '🪣', '🩴', '🐟', '🦞', '🥥'],
    fond: fondPlage,
  },
  {
    id: 'zoo',
    nom: 'Le zoo',
    graine: 23,
    bases: {
      '🐧': 'le manchot', '🦁': 'le lion', '🐒': 'le singe', '🦒': 'la girafe', '🐘': 'l’éléphant',
      '🐼': 'le panda', '🦓': 'le zèbre', '🦛': 'l’hippopotame', '🐯': 'le tigre', '🦜': 'le perroquet',
    },
    figurants: ['🦏', '🐊', '🦘', '🐻', '🦩', '🌳', '🪨', '🧒', '👨', '👩', '🍿', '🦔'],
    fond: fondZoo,
  },
  {
    id: 'stade',
    nom: 'Le stade',
    graine: 37,
    bases: {
      '👴': 'le papi', '👵': 'la mamie', '🧒': 'l’enfant', '👩': 'la supportrice', '👨': 'le supporter',
      '🧔': 'le barbu', '👱': 'le blondinet', '🐶': 'le chien', '🐦': 'l’oiseau', '🤖': 'le robot',
    },
    figurants: ['🙋', '🙆', '⚽', '📣', '🚩', '🌭', '🥤', '🏆', '🧑', '👧', '👦', '🥁'],
    fond: fondStade,
  },
  {
    id: 'noel',
    nom: 'Le marché de Noël',
    graine: 41,
    bases: {
      '🎅': 'le père Noël', '🤶': 'la mère Noël', '⛄': 'le bonhomme de neige', '🦌': 'le cerf', '🧒': 'l’enfant',
      '👵': 'la mamie', '🐶': 'le chien', '🧝': 'l’elfe', '👼': 'l’angelot', '🐻': 'l’ours',
    },
    figurants: ['🎄', '🎁', '🍪', '🔔', '🕯️', '🧦', '🥨', '☕', '🧣', '🍬', '👨', '👩'],
    fond: fondNoel,
  },
  {
    id: 'espace',
    nom: 'L’espace',
    graine: 53,
    bases: {
      '👽': 'l’extraterrestre', '👾': 'le monstre violet', '🤖': 'le robot', '🧑‍🚀': 'l’astronaute', '🐵': 'le singe',
      '🐶': 'le chien', '🐱': 'le chat', '🌚': 'la lune', '🌞': 'le soleil', '🐸': 'la grenouille',
    },
    figurants: ['🚀', '🛸', '🪐', '🛰️', '☄️', '🌍', '🔭', '🌌', '💫', '🌑', '📡', '🔋'],
    fond: fondEspace,
  },
  {
    id: 'chateau-hante',
    nom: 'Le château hanté',
    graine: 67,
    bases: {
      '👻': 'le fantôme', '🧛': 'le vampire', '🧟': 'le zombie', '🧙': 'le mage', '🎃': 'la citrouille',
      '💀': 'le crâne', '🐺': 'le loup', '🐱': 'le chat', '🦇': 'la chauve-souris', '👹': 'l’ogre',
    },
    figurants: ['🕷️', '🕸️', '🕯️', '⚰️', '🔮', '🧪', '🗝️', '🐀', '🦉', '🧹', '🪦', '🍷'],
    fond: fondChateau,
  },
  {
    id: 'metro',
    nom: 'Le métro',
    graine: 71,
    bases: {
      '👮': 'l’agent', '👷': 'l’ouvrier', '👴': 'le papi', '👵': 'la mamie', '🧔': 'le barbu',
      '👱': 'le blondinet', '🧒': 'l’enfant', '👶': 'le bébé', '🐶': 'le chien', '🐭': 'la souris',
    },
    figurants: ['🎒', '💼', '📱', '🎧', '🧳', '🎫', '🎸', '📰', '☕', '👩', '👨', '🛴'],
    fond: fondMetro,
  },
  {
    id: 'ferme',
    nom: 'La ferme',
    graine: 83,
    bases: {
      '🐮': 'la vache', '🐷': 'le cochon', '🐔': 'la poule', '🐴': 'le cheval', '🐑': 'le mouton',
      '🐐': 'la chèvre', '🦆': 'le canard', '🐰': 'le lapin', '🧑‍🌾': 'l’agriculteur', '🐶': 'le chien',
    },
    figurants: ['🚜', '🌽', '🥕', '🥚', '🌻', '🐤', '🌾', '🍎', '🪵', '🐝', '🥛', '🎃'],
    fond: fondFerme,
  },
  {
    id: 'ski',
    nom: 'La station de ski',
    graine: 97,
    bases: {
      '⛄': 'le bonhomme de neige', '🐧': 'le manchot', '🐻': 'l’ours', '🧒': 'l’enfant', '👨': 'le papa',
      '👩': 'la maman', '🐶': 'le chien', '🦊': 'le renard', '🧔': 'le barbu', '🐰': 'le lapin',
    },
    figurants: ['⛷️', '🏂', '🎿', '🛷', '🌲', '🧤', '🧣', '☕', '🧀', '🚡', '🏔️', '⛸️'],
    fond: fondSki,
  },
  {
    id: 'fond-marin',
    nom: 'Le fond de la mer',
    graine: 101,
    bases: {
      '🐙': 'la pieuvre', '🦀': 'le crabe', '🐢': 'la tortue', '🐬': 'le dauphin', '🦈': 'le requin',
      '🐳': 'la baleine', '🐡': 'le poisson-globe', '🧜': 'la sirène', '🦭': 'le phoque', '🦞': 'le homard',
    },
    figurants: ['🐟', '🐠', '🐚', '🦐', '🦑', '⚓', '💎', '🦪', '🌊', '🗿', '🤿', '🏺'],
    fond: fondMarin,
  },
  {
    id: 'foret',
    nom: 'La forêt',
    graine: 113,
    bases: {
      '🦊': 'le renard', '🐻': 'l’ours', '🦌': 'le cerf', '🐗': 'le sanglier', '🦉': 'le hibou',
      '🐿️': 'l’écureuil', '🦔': 'le hérisson', '🐺': 'le loup', '🐸': 'la grenouille', '🧚': 'la fée',
    },
    figurants: ['🌲', '🌳', '🍄', '🌿', '🍂', '🐌', '🐛', '🪵', '🌰', '🐞', '⛺', '🍓'],
    fond: fondForet,
  },
  {
    id: 'ville',
    nom: 'La grande ville',
    graine: 127,
    bases: {
      '👷': 'l’ouvrier', '👮': 'l’agent', '👩‍🍳': 'la cuisinière', '🧑‍🚒': 'le pompier', '🕵️': 'le détective',
      '👸': 'la princesse', '🐶': 'le chien', '🐦': 'le pigeon', '🤡': 'le clown', '🧒': 'l’enfant',
    },
    figurants: ['🚕', '🚌', '🚲', '🛵', '🚒', '🚦', '🛍️', '🌳', '📮', '🍕', '👩', '👨'],
    fond: fondVille,
  },
];

// Générateur pseudo-aléatoire à graine (mulberry32) : les scènes ne changent pas d'une construction à l'autre.
export function generateur(graine) {
  let etat = graine >>> 0;
  return () => {
    etat = (etat + 0x6D2B79F5) >>> 0;
    let t = etat;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function melangerAvec(aleatoire, liste) {
  const copie = [...liste];
  for (let i = copie.length - 1; i > 0; i--) {
    const j = Math.floor(aleatoire() * (i + 1));
    [copie[i], copie[j]] = [copie[j], copie[i]];
  }
  return copie;
}

function auHasard(aleatoire, liste) {
  return liste[Math.floor(aleatoire() * liste.length)];
}

function majuscule(texte) {
  return texte.charAt(0).toUpperCase() + texte.slice(1);
}

// ---------- Fonds ----------

function fondPlage() {
  const vagues = Array.from({ length: 9 }, (_, i) => {
    const y = 80 + i * 90;
    return `<path d="M0 ${y} Q 150 ${y - 30} 300 ${y} T 600 ${y} T 900 ${y} T 1200 ${y} T 1500 ${y} T 1800 ${y} T 2100 ${y} T 2400 ${y} T 2700 ${y} T 3000 ${y} T 3300 ${y} T 3600 ${y}" fill="none" stroke="#9FDCF7" stroke-width="8"/>`;
  });
  return [
    `<rect width="${LARGEUR}" height="${HAUTEUR}" fill="#F4D99B"/>`,
    `<rect width="${LARGEUR}" height="860" fill="#3FA7E0"/>`,
    ...vagues,
    `<path d="M0 860 Q 450 940 900 860 T 1800 860 T 2700 860 T 3600 860 V 900 H 0 Z" fill="#FFFFFF" opacity="0.8"/>`,
  ];
}

function fondZoo() {
  const enclos = [];
  for (let colonne = 0; colonne < 4; colonne++) {
    for (let ligne = 0; ligne < 3; ligne++) {
      const x = 60 + colonne * 900;
      const y = 60 + ligne * 780;
      enclos.push(`<rect x="${x}" y="${y}" width="780" height="660" rx="40" fill="#A6D67F" stroke="#8B5A2B" stroke-width="14" stroke-dasharray="40 20"/>`);
    }
  }
  return [`<rect width="${LARGEUR}" height="${HAUTEUR}" fill="#E8D6A8"/>`, ...enclos];
}

function fondStade() {
  const bandes = Array.from({ length: 10 }, (_, i) => `<rect x="${700 + i * 220}" y="560" width="110" height="1280" fill="#4FA84A"/>`);
  return [
    `<rect width="${LARGEUR}" height="${HAUTEUR}" fill="#A9AFB8"/>`,
    ...Array.from({ length: 12 }, (_, i) => `<rect x="0" y="${i * 200}" width="${LARGEUR}" height="100" fill="#BFC4CC"/>`),
    `<rect x="700" y="560" width="2200" height="1280" fill="#5DBB57"/>`,
    ...bandes,
    `<rect x="740" y="600" width="2120" height="1200" fill="none" stroke="#FFFFFF" stroke-width="10"/>`,
    `<line x1="1800" y1="600" x2="1800" y2="1800" stroke="#FFFFFF" stroke-width="10"/>`,
    `<circle cx="1800" cy="1200" r="170" fill="none" stroke="#FFFFFF" stroke-width="10"/>`,
  ];
}

// Des motifs semés au hasard, toujours aux mêmes endroits (graine propre au décor).
function semer(graine, nombre, dessiner, { haut = 0, bas = HAUTEUR } = {}) {
  const aleatoire = generateur(graine);
  return Array.from({ length: nombre }, () => dessiner(
    Math.round(aleatoire() * LARGEUR), Math.round(haut + aleatoire() * (bas - haut)), aleatoire,
  ));
}

const rect = (x, y, largeur, hauteur, couleur, reste = '') => `<rect x="${x}" y="${y}" width="${largeur}" height="${hauteur}" fill="${couleur}"${reste}/>`;
const rond = (x, y, rayon, couleur, reste = '') => `<circle cx="${x}" cy="${y}" r="${rayon}" fill="${couleur}"${reste}/>`;
const forme = (chemin, couleur, reste = '') => `<path d="${chemin}" fill="${couleur}"${reste}/>`;
const repeter = (nombre, dessiner) => Array.from({ length: nombre }, (_, i) => dessiner(i)).flat();

function fondNoel() {
  const cabane = (x, y, i) => {
    const toile = ['#C8453B', '#3E8E5A', '#D99A2B'][i % 3];
    return [
      rect(x, y + 110, 480, 230, '#A87148'), rect(x + 40, y + 160, 400, 110, '#F7DFA6'),
      forme(`M${x - 30} ${y + 120} L${x + 240} ${y} L${x + 510} ${y + 120} Z`, '#FFFFFF'),
      ...repeter(6, (j) => rect(x + j * 80, y + 110, 80, 44, j % 2 ? '#FFFFFF' : toile)),
    ];
  };
  const guirlande = (y) => [
    `<path d="M0 ${y} ${repeter(9, (i) => `Q ${i * 400 + 200} ${y + 110} ${(i + 1) * 400} ${y}`).join(' ')}" fill="none" stroke="#4B5A78" stroke-width="6"/>`,
    ...repeter(36, (i) => rond(i * 100 + 50, y + 18 + Math.round(38 * Math.sin((((i % 4) + 0.5) * Math.PI) / 4)), 13, ['#FF6B6B', '#FFD166', '#6BCB77', '#4D96FF'][i % 4])),
  ];
  return [
    rect(0, 0, LARGEUR, HAUTEUR, '#BFD3E8'),
    ...repeter(3, (ligne) => forme(`M0 ${620 + ligne * 780} Q 900 ${560 + ligne * 780} 1800 ${620 + ligne * 780} T 3600 ${620 + ligne * 780} V ${820 + ligne * 780} H 0 Z`, '#E9F1FA')),
    ...repeter(3, (ligne) => repeter(6, (i) => cabane(70 + i * 600, 230 + ligne * 780, i + ligne))),
    ...repeter(3, (ligne) => guirlande(60 + ligne * 780)),
    ...semer(141, 260, (x, y, a) => rond(x, y, 4 + Math.round(a() * 6), '#FFFFFF', ' opacity="0.8"')),
  ];
}

function fondEspace() {
  const planete = (x, y, r, couleur, ombre, anneau) => [
    rond(x, y, r, couleur), forme(`M${x} ${y - r} A ${r} ${r} 0 0 1 ${x} ${y + r} A ${Math.round(r * 1.5)} ${Math.round(r * 1.5)} 0 0 0 ${x} ${y - r} Z`, ombre),
    ...(anneau ? [`<ellipse cx="${x}" cy="${y}" rx="${Math.round(r * 1.7)}" ry="${Math.round(r * 0.35)}" fill="none" stroke="${anneau}" stroke-width="22" transform="rotate(-18 ${x} ${y})"/>`] : []),
  ];
  return [
    rect(0, 0, LARGEUR, HAUTEUR, '#2A2E63'),
    ...semer(153, 9, (x, y, a) => `<ellipse cx="${x}" cy="${y}" rx="${500 + Math.round(a() * 400)}" ry="${180 + Math.round(a() * 160)}" fill="${a() < 0.5 ? '#4A3F8F' : '#2F5C9E'}" opacity="0.45"/>`),
    ...semer(154, 420, (x, y, a) => rond(x, y, 2 + Math.round(a() * 5), a() < 0.2 ? '#FFE9A8' : '#FFFFFF')),
    ...planete(620, 520, 260, '#D98A5B', '#B56E43', '#EBC9A4'), ...planete(2850, 480, 190, '#6FB7C9', '#5297AB'),
    ...planete(1850, 1300, 330, '#8E79C9', '#7360AD'), ...planete(480, 1900, 210, '#7FBF7B', '#65A561'),
    ...planete(3100, 1900, 280, '#D9B45B', '#BD9742', '#F0DFB1'),
  ];
}

function fondChateau() {
  const tour = (x, y, largeur, hauteur) => [
    rect(x, y, largeur, hauteur, '#77739B'),
    ...repeter(Math.floor(largeur / 80), (i) => (i % 2 ? [] : [rect(x + i * 80, y - 50, 80, 52, '#77739B')])),
    ...repeter(Math.floor(hauteur / 330), (i) => forme(`M${x + largeur / 2 - 45} ${y + 210 + i * 330} v -90 a 45 45 0 0 1 90 0 v 90 Z`, i % 2 ? '#F2C75C' : '#4B476E')),
  ];
  return [
    rect(0, 0, LARGEUR, HAUTEUR, '#5A5F94'),
    rond(3000, 380, 240, '#F6E7B4'), rond(2920, 330, 40, '#E5D397'), rond(3080, 450, 60, '#E5D397'),
    ...semer(167, 90, (x, y) => rond(x, y, 5, '#D9DCF5'), { bas: 900 }),
    forme('M0 1500 Q 900 1300 1800 1480 T 3600 1420 V 2400 H 0 Z', '#4F7A62'),
    ...tour(500, 620, 480, 1200), ...tour(1480, 400, 640, 1400), ...tour(2500, 760, 480, 1080), rect(900, 1080, 1700, 760, '#8681AB'),
    forme('M1620 1840 V 1500 a 180 180 0 0 1 360 0 V 1840 Z', '#6B4A3A'),
    ...repeter(11, (i) => forme(`M${120 + i * 330} 2300 v -130 a 60 60 0 0 1 120 0 v 130 Z`, '#A3A7B8')),
    ...semer(168, 60, (x, y) => `<path d="M${x} ${y} q 14 -50 4 -80 M${x} ${y} q 26 -30 34 -64" fill="none" stroke="#3E6650" stroke-width="8"/>`, { haut: 1900 }),
  ];
}

function fondMetro() {
  const rame = (y, couleur) => [
    rect(0, y, LARGEUR, 330, couleur), rect(0, y + 240, LARGEUR, 30, '#FFFFFF'),
    ...repeter(12, (i) => rect(30 + i * 300, y + 50, 180, 150, '#CDE6F2', ' rx="18"')),
    ...repeter(12, (i) => rect(232 + i * 300, y + 40, 76, 290, '#E8EDF0', ' stroke="#8AA0AB" stroke-width="6"')),
  ];
  return [
    rect(0, 0, LARGEUR, HAUTEUR, '#EDEAE0'),
    ...repeter(24, (i) => rect(0, i * 100, LARGEUR, 4, '#D8D3C4')), ...repeter(36, (i) => rect(i * 100, 0, 4, HAUTEUR, '#D8D3C4')),
    ...repeter(3, (i) => [...rame(260 + i * 780, ['#4C9F8B', '#D98050', '#5F83C4'][i]), rect(0, 600 + i * 780, LARGEUR, 34, '#F3C846'), rect(0, 634 + i * 780, LARGEUR, 60, '#9A9A9A')]),
    ...repeter(3, (ligne) => repeter(4, (i) => [rect(200 + i * 900, 50 + ligne * 780, 420, 120, '#2E5AA8', ' rx="14"'), rect(230 + i * 900, 98 + ligne * 780, 360, 24, '#FFFFFF')])),
  ];
}

function fondFerme() {
  const grange = (x, y) => [
    rect(x, y, 620, 420, '#C4574A'), forme(`M${x - 50} ${y + 20} L${x + 310} ${y - 230} L${x + 670} ${y + 20} Z`, '#7D4A3C'),
    rect(x + 200, y + 160, 220, 260, '#F2E3CB'), `<path d="M${x + 200} ${y + 160} l 220 260 m 0 -260 l -220 260" stroke="#C4574A" stroke-width="16"/>`,
  ];
  const champ = (x, y, largeur, hauteur, couleur, sillon) => [
    rect(x, y, largeur, hauteur, couleur, ' rx="30"'),
    ...repeter(Math.floor(hauteur / 70) - 1, (i) => rect(x + 30, y + 55 + i * 70, largeur - 60, 12, sillon, ' rx="6"')),
  ];
  return [
    rect(0, 0, LARGEUR, HAUTEUR, '#A9D488'), rect(0, 0, LARGEUR, 360, '#BCE3F5'),
    forme('M0 360 Q 600 200 1200 340 T 2400 320 T 3600 340 V 480 H 0 Z', '#8CC06B'),
    ...champ(80, 560, 1000, 700, '#E6C766', '#D1AE48'), ...champ(2500, 1500, 1000, 780, '#B98A5E', '#9E7148'),
    ...champ(1300, 1660, 900, 600, '#8FBF5A', '#77A645'), ...grange(1500, 560), ...grange(400, 1780),
    '<ellipse cx="2900" cy="960" rx="460" ry="230" fill="#7FC4E8" stroke="#D9C58F" stroke-width="24"/>',
    ...repeter(30, (i) => rect(20 + i * 120, 1380, 24, 120, '#8B5A2B')), rect(0, 1410, LARGEUR, 18, '#8B5A2B'), rect(0, 1456, LARGEUR, 18, '#8B5A2B'),
  ];
}

function fondSki() {
  const mont = (x, y, largeur, hauteur) => [
    forme(`M${x} ${y + hauteur} L${x + largeur / 2} ${y} L${x + largeur} ${y + hauteur} Z`, '#8FA6BF'),
    forme(`M${x + largeur / 2} ${y} l ${largeur * 0.15} ${hauteur * 0.3} l ${-largeur * 0.08} ${-hauteur * 0.05} l ${-largeur * 0.07} ${hauteur * 0.08} l ${-largeur * 0.07} ${-hauteur * 0.08} l ${-largeur * 0.08} ${hauteur * 0.05} Z`, '#FFFFFF'),
  ];
  const sapin = (x, y) => [0, 1, 2].map((i) => forme(`M${x} ${y + i * 34} l ${40 + i * 12} 66 h ${-80 - i * 24} Z`, '#5C9C74'));
  return [
    rect(0, 0, LARGEUR, HAUTEUR, '#A9D3EE'), ...mont(-200, 120, 1500, 700), ...mont(900, 40, 1700, 780), ...mont(2200, 160, 1600, 660),
    forme('M0 720 Q 900 600 1800 740 T 3600 700 V 2400 H 0 Z', '#E3EDF6'),
    ...repeter(4, (i) => `<path d="M${-100 + i * 900} 2400 Q ${500 + i * 900} 1900 ${300 + i * 800} 1500 T ${900 + i * 700} 780" fill="none" stroke="#C7D8E8" stroke-width="60"/>`),
    '<line x1="0" y1="1500" x2="3600" y2="500" stroke="#5F6C7B" stroke-width="10"/>',
    ...repeter(6, (i) => [rect(290 + i * 600, 1420 - i * 166, 20, 520, '#7C8896'), rect(480 + i * 600, 1400 - i * 166, 110, 90, '#E4574F', ' rx="16"')]),
    ...semer(197, 46, (x, y) => sapin(x, y), { haut: 900, bas: 2250 }).flat(),
  ];
}

function fondMarin() {
  const algue = (x, y, a) => `<path d="M${x} ${y} q ${-50 - Math.round(a() * 30)} -90 0 -180 t 0 -180" fill="none" stroke="${a() < 0.5 ? '#3FA98A' : '#58B368'}" stroke-width="22" stroke-linecap="round"/>`;
  return [
    rect(0, 0, LARGEUR, HAUTEUR, '#4FB0DB'), rect(0, 800, LARGEUR, 800, '#3F9CCB'), rect(0, 1500, LARGEUR, 900, '#348BBA'),
    ...repeter(6, (i) => forme(`M${200 + i * 620} 0 h 160 l -260 1500 h -260 Z`, '#FFFFFF', ' opacity="0.09"')),
    forme('M0 2020 Q 600 1900 1200 2000 T 2400 1980 T 3600 2020 V 2400 H 0 Z', '#E8CF95'),
    forme('M1200 1960 L1330 1560 L2350 1640 L2280 1990 Z', '#8A5F42'), rect(1760, 1160, 34, 460, '#6E4A33'),
    forme('M1800 1190 Q 2100 1300 1800 1500 Z', '#D9D2BE'), ...repeter(5, (i) => rond(1460 + i * 170, 1760 + i * 14, 42, '#BFE3F0', ' stroke="#6E4A33" stroke-width="14"')),
    ...semer(201, 26, algue, { haut: 2080, bas: 2360 }),
    ...semer(202, 12, (x, y, a) => `<path d="M${x} ${y} v -120 m 0 60 l -60 -70 m 60 40 l 60 -80" fill="none" stroke="${a() < 0.5 ? '#F28B82' : '#F2B05E'}" stroke-width="30" stroke-linecap="round"/>`, { haut: 2050, bas: 2360 }),
    ...semer(203, 90, (x, y, a) => rond(x, y, 8 + Math.round(a() * 16), 'none', ' stroke="#CBEBF7" stroke-width="5"')),
  ];
}

function fondForet() {
  const arbre = (x, y, a) => {
    const vert = ['#7FB069', '#6BA368', '#93BF6B'][Math.floor(a() * 3)];
    return [rect(x - 24, y, 48, 170, '#8A6242'), rond(x, y - 60, 130, vert), rond(x - 90, y, 90, vert), rond(x + 90, y, 90, vert)];
  };
  return [
    rect(0, 0, LARGEUR, HAUTEUR, '#B9D99A'),
    ...semer(213, 26, (x, y, a) => `<ellipse cx="${x}" cy="${y}" rx="${200 + Math.round(a() * 200)}" ry="70" fill="#A6CC85"/>`),
    '<path d="M-60 900 C 700 700 1100 1500 1900 1250 S 2900 900 3700 1300" fill="none" stroke="#7CC3E3" stroke-width="190"/>',
    '<path d="M-60 900 C 700 700 1100 1500 1900 1250 S 2900 900 3700 1300" fill="none" stroke="#A3DAF0" stroke-width="40"/>',
    '<path d="M1300 2460 C 1500 1800 2200 1700 2300 -60" fill="none" stroke="#DCC597" stroke-width="150"/>',
    rect(2010, 1090, 220, 330, '#A87148'), ...repeter(5, (i) => rect(2010, 1110 + i * 64, 220, 12, '#8A5A38')),
    ...semer(214, 30, arbre, { haut: 160, bas: 2200 }).flat(),
  ];
}

function fondVille() {
  const immeuble = (x, y, largeur, hauteur, couleur) => [
    rect(x, y, largeur, hauteur, couleur), rect(x, y, largeur, 20, '#FFFFFF', ' opacity="0.5"'),
    ...repeter(Math.floor((hauteur - 60) / 100), (ligne) => repeter(Math.floor((largeur - 40) / 90), (i) => rect(x + 35 + i * 90, y + 55 + ligne * 100, 50, 60, (i + ligne) % 4 ? '#D7ECF5' : '#F7DE8F'))),
  ];
  const couleurs = ['#D9A48F', '#A9B8D4', '#C9BC96', '#B5CDB0', '#CFA9BF'];
  const rue = (y) => [
    rect(0, y, LARGEUR, 50, '#D6D3CC'), rect(0, y + 50, LARGEUR, 190, '#85888F'), rect(0, y + 240, LARGEUR, 50, '#D6D3CC'),
    ...repeter(18, (i) => rect(40 + i * 200, y + 138, 110, 14, '#FFFFFF')),
    ...repeter(3, (i) => repeter(5, (j) => rect(520 + i * 1200, y + 62 + j * 36, 130, 20, '#FFFFFF'))),
  ];
  return [
    rect(0, 0, LARGEUR, HAUTEUR, '#BFE0F0'),
    ...repeter(3, (ligne) => repeter(9, (i) => {
      const hauteur = 380 + ((i * 7 + ligne * 5) % 4) * 40;
      return immeuble(i * 400, 510 + ligne * 800 - hauteur, 390, hauteur, couleurs[(i + ligne * 2) % 5]);
    })),
    ...repeter(3, (ligne) => rue(510 + ligne * 800)),
  ];
}

// ---------- Placement ----------

function cases() {
  const liste = [];
  for (let ligne = 0; ligne < HAUTEUR / CASE; ligne++) {
    for (let colonne = 0; colonne < LARGEUR / CASE; colonne++) liste.push({ ligne, colonne });
  }
  return liste;
}

// Centre d'une case, décalé un peu au hasard ; jamais au bord de l'image.
function positionDans(aleatoire, { ligne, colonne }) {
  const decalage = () => Math.round((aleatoire() - 0.5) * 36);
  return {
    x: Math.min(LARGEUR - 60, Math.max(60, colonne * CASE + CASE / 2 + decalage())),
    y: Math.min(HAUTEUR - 60, Math.max(60, ligne * CASE + CASE / 2 + decalage())),
  };
}

// Une scène : { details, objets } ; chaque objet { base, accessoire, x, y }.
export function construireScene(theme) {
  const aleatoire = generateur(theme.graine);
  const bases = Object.keys(theme.bases);
  const accessoires = Object.keys(ACCESSOIRES);
  const libres = melangerAvec(aleatoire, cases());
  const occupees = [];
  // Les détails : sur des cases éloignées les unes des autres (4 cases au moins).
  const prendreCaseEloignee = () => {
    const index = libres.findIndex((c) => occupees.every((o) => Math.hypot(o.ligne - c.ligne, o.colonne - c.colonne) >= 4));
    const [choisie] = libres.splice(index, 1);
    occupees.push(choisie);
    return choisie;
  };
  const paires = melangerAvec(aleatoire, bases).map((base, i) => ({ base, accessoire: accessoires[(i * 3) % accessoires.length] }))
    .slice(0, DETAILS_PAR_SCENE);
  const estDetail = (base, accessoire) => paires.some((p) => p.base === base && p.accessoire === accessoire);
  const details = paires.map(({ base, accessoire }, i) => ({
    id: `${theme.id}-${i + 1}`,
    base,
    accessoire,
    texte: `${majuscule(theme.bases[base])} avec ${ACCESSOIRES[accessoire]}`,
    ...positionDans(aleatoire, prendreCaseEloignee()),
  }));

  const objets = details.map(({ base, accessoire, x, y }) => ({ base, accessoire, x, y }));
  const poser = (base, accessoire) => objets.push({ base, accessoire, ...positionDans(aleatoire, libres.pop()) });
  // Les leurres : la même base avec un autre accessoire, le même accessoire sur une autre base.
  for (const { base, accessoire } of paires) {
    for (let i = 0; i < LEURRES_PAR_DETAIL; i++) {
      const autre = i % 2 === 0
        ? { base, accessoire: auHasard(aleatoire, accessoires) }
        : { base: auHasard(aleatoire, bases), accessoire };
      if (!estDetail(autre.base, autre.accessoire)) poser(autre.base, autre.accessoire);
    }
  }
  // Les figurants : la plupart sans accessoire, quelques-uns avec (jamais une paire de détail).
  const nombre = Math.round(libres.length * REMPLISSAGE);
  for (let i = 0; i < nombre; i++) {
    const avecBase = aleatoire() < 0.45;
    const base = avecBase ? auHasard(aleatoire, bases) : auHasard(aleatoire, theme.figurants);
    let accessoire = null;
    if (avecBase && aleatoire() < 0.25) {
      accessoire = auHasard(aleatoire, accessoires);
      if (estDetail(base, accessoire)) accessoire = null;
    }
    poser(base, accessoire);
  }
  // Dans le fichier, les objets sont mélangés : l'ordre ne trahit pas les détails.
  return { details, objets: melangerAvec(aleatoire, objets) };
}

function dessinObjet({ base, accessoire, x, y }) {
  const corps = `<text x="${x}" y="${y}" font-size="${TAILLE_EMOJI}">${base}</text>`;
  if (!accessoire) return corps;
  return `${corps}<text x="${x + 26}" y="${y - 30}" font-size="${TAILLE_ACCESSOIRE}">${accessoire}</text>`;
}

export function svgDe(theme, objets) {
  return [
    `<svg xmlns="http://www.w3.org/2000/svg" width="${LARGEUR}" height="${HAUTEUR}" viewBox="0 0 ${LARGEUR} ${HAUTEUR}">`,
    ...theme.fond(),
    `<g font-family="${POLICE}" text-anchor="middle" dominant-baseline="central">`,
    ...objets.map(dessinObjet),
    '</g>',
    '</svg>',
    '',
  ].join('\n');
}

// Lancé en ligne de commande : écrit les SVG et le catalogue.
if (import.meta.url === pathToFileURL(process.argv[1]).href) {
  const dossier = fileURLToPath(new URL('../public/cherche-trouve/', import.meta.url));
  mkdirSync(dossier, { recursive: true });
  const catalogue = THEMES.map((theme) => {
    const { details, objets } = construireScene(theme);
    writeFileSync(`${dossier}${theme.id}.svg`, svgDe(theme, objets));
    console.log(`${theme.nom} : ${objets.length} objets, ${details.length} détails`);
    return {
      id: theme.id, nom: theme.nom, image: `/cherche-trouve/${theme.id}.svg`, largeur: LARGEUR, hauteur: HAUTEUR, details,
    };
  });
  const lignes = catalogue.map((scene) => `  ${JSON.stringify(scene)}`);
  writeFileSync(fileURLToPath(new URL('../data/cherche-trouve.json', import.meta.url)), `[\n${lignes.join(',\n')}\n]\n`);
}
