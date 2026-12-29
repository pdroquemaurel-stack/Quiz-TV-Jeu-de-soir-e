// Les cartes du Village endormi, dessinées pour le jeu (SVG) : le dos, et une illustration par
// rôle. Partagées par la TV et le téléphone.

const TRAIT_CARTE = `stroke="${CONTOUR}" stroke-width="5" stroke-linejoin="round" stroke-linecap="round"`;
const PEAU = '#F6C79B';

const yeuxCarte = (x1, x2, y, r = 5) => `<circle cx="${x1}" cy="${y}" r="${r}" fill="${CONTOUR}" stroke="none"/><circle cx="${x2}" cy="${y}" r="${r}" fill="${CONTOUR}" stroke="none"/>`;
const joues = (x1, x2, y) => `<ellipse cx="${x1}" cy="${y}" rx="8" ry="5" fill="#FF8FA3" stroke="none"/><ellipse cx="${x2}" cy="${y}" rx="8" ry="5" fill="#FF8FA3" stroke="none"/>`;
const etoile = (x, y, r) => `<path d="M${x} ${y - r}l${r * 0.3} ${r * 0.7} ${r * 0.7} ${r * 0.3}-${r * 0.7} ${r * 0.3}-${r * 0.3} ${r * 0.7}-${r * 0.3}-${r * 0.7}-${r * 0.7}-${r * 0.3} ${r * 0.7}-${r * 0.3}Z" fill="#FFE9A8" stroke="none"/>`;

// fond : le ciel, du haut vers le bas. dessin : au-dessus d'une colline, le nom est dessous.
const ILLUSTRATIONS = {
  villageois: {
    fond: ['#8FD6F5', '#D9F3FF'], colline: '#8BC34A',
    dessin: `<path d="M30 92h34v44H30Z" fill="#FFF1CC"/><path d="M24 94l23-22 23 22Z" fill="#E4572E"/><path d="M42 112h11v24H42Z" fill="#9A5B34"/>
      <path d="M160 74v138M146 74v20q0 12 14 12t14-12V74" fill="none" stroke-width="6"/>
      <path d="M52 226q0-58 48-58t48 58Z" fill="#2F6BFF"/><path d="M80 170l6 56M120 170l-6 56" fill="none" stroke="#FFC01F" stroke-width="8"/>
      <circle cx="100" cy="130" r="38" fill="${PEAU}"/>${joues(76, 124, 140)}${yeuxCarte(86, 114, 128)}<path d="M86 144q14 13 28 0" fill="none"/>
      <path d="M76 158q24 24 48 0l-8 20q-16 10-32 0Z" fill="#B5723A"/>
      <path d="M44 108q56-20 112 0-8 14-56 14t-56-14Z" fill="#F5C445"/><path d="M70 101q4-34 30-34t30 34q-30 12-60 0Z" fill="#F5C445"/><path d="M70 98q30 11 60 0" fill="none" stroke="#E4572E" stroke-width="7"/>`,
  },
  loup: {
    fond: ['#2A1A4A', '#7A3B69'], colline: '#33224F',
    dessin: `<circle cx="150" cy="60" r="26" fill="#FFE9A8"/><path d="M40 228q-4-62 60-62t60 62Z" fill="#59617A"/>
      <path d="M52 108 46 58 82 84ZM148 108l6-50-36 26Z" fill="#59617A"/><path d="M56 88l-2-14 14 10M144 88l2-14-14 10" fill="none" stroke="#FF8FA3" stroke-width="6"/>
      <path d="M48 118Q52 78 100 78t52 40l12 20-20 4q-10 34-44 34t-44-34l-20-4Z" fill="#7F89A6"/>
      <path d="M72 134q28-22 56 0 6 32-28 40-34-8-28-40Z" fill="#E9EDF7"/><path d="M88 132q12-9 24 0-2 12-12 14-10-2-12-14Z" fill="${CONTOUR}"/>
      <path d="M100 146v8M80 154q20 12 40 0" fill="none"/><path d="M86 157l5 12 5-10ZM114 157l-5 12-5-10Z" fill="#fff" stroke-width="3"/>
      <path d="M66 108l24 8q-6 12-16 8ZM134 108l-24 8q6 12 16 8Z" fill="#FFD23F"/>${yeuxCarte(80, 120, 116, 3.5)}
      <path d="M66 86Q74 34 118 40q40 8 50 62-12 5-20-2-6-22-14-14Q100 70 66 86Z" fill="#3E9BFF"/><path d="M84 52l10 26M108 41l10 38" fill="none" stroke="#FFF8E2" stroke-width="6"/><path d="M64 89q36-19 74 0" fill="none" stroke="#FFF8E2" stroke-width="10"/><circle cx="159" cy="108" r="10" fill="#FFC01F"/>`,
  },
  voyante: {
    fond: ['#4B2A8C', '#B48CF2'], colline: '#5B3AA0',
    dessin: `${etoile(36, 60, 13)}${etoile(164, 52, 16)}${etoile(158, 112, 9)}<path d="M44 230q0-62 56-62t56 62Z" fill="#E0457B"/>
      <path d="M58 128q-6-60 42-60t42 60q10 34-6 48H64q-16-14-6-48Z" fill="#17A3A3"/><circle cx="100" cy="124" r="34" fill="${PEAU}"/>${joues(80, 120, 136)}
      <path d="M78 124q8 7 15 0M107 124q8 7 15 0M90 142q10 8 20 0" fill="none"/>
      <path d="M64 108q36-26 72 0" fill="none" stroke="#FFC01F" stroke-width="9"/><path d="M88 94q12-13 24 0-12 13-24 0Z" fill="#fff" stroke-width="4"/><circle cx="100" cy="94" r="5" fill="#4B2A8C" stroke="none"/>
      <path d="M72 220q28 12 56 0l6 12H66Z" fill="#9A5B34"/><circle cx="100" cy="194" r="29" fill="#BDEBFF"/><path d="M84 184q6-10 16-11" fill="none" stroke="#fff" stroke-width="6"/>${etoile(106, 200, 13)}
      <path d="M54 212q8-20 24-14M146 212q-8-20-24-14" fill="none" stroke="${PEAU}" stroke-width="15"/>`,
  },
  sorciere: {
    fond: ['#16433F', '#6CC59A'], colline: '#1F5A4A',
    dessin: `<circle cx="42" cy="58" r="20" fill="#FFE9A8"/><path d="M44 230q0-60 56-60t56 60Z" fill="#6B3FA0"/>
      <path d="M58 122q-14 40-8 58l24-8 52 0 24 8q6-18-8-58Z" fill="#FF7A00"/><circle cx="100" cy="134" r="33" fill="${PEAU}"/>${joues(80, 120, 146)}${yeuxCarte(88, 112, 130)}
      <path d="M78 120l15 4M122 120l-15 4" fill="none"/><path d="M86 148q16 10 28-2" fill="none"/><path d="M100 132l6 10h-8" fill="none" stroke-width="4"/>
      <path d="M36 112q64-24 128 0-12 12-64 12t-64-12Z" fill="#33224F"/><path d="M66 105Q84 60 122 34q-8 22 14 72-34 12-70-1Z" fill="#33224F"/><path d="M67 104q34 13 69 0" fill="none" stroke="#FFC01F" stroke-width="8"/>
      <g><path d="M44 176h16v12l10 22q2 16-18 16t-18-16l10-22Z" fill="#fff"/><path d="M39 202h26l5 9q1 15-18 15t-18-15Z" fill="#FF4F8B" stroke="none"/><path d="M44 176h16v12l10 22q2 16-18 16t-18-16l10-22Z" fill="none"/><path d="M46 168h12v8H46Z" fill="#9A5B34"/></g>
      <g transform="translate(96)"><path d="M39 202h26l5 9q1 15-18 15t-18-15Z" fill="#8BE000" stroke="none"/><path d="M44 176h16v12l10 22q2 16-18 16t-18-16l10-22Z" fill="none"/><path d="M46 168h12v8H46Z" fill="#9A5B34"/></g>`,
  },
  chasseur: {
    fond: ['#FFB347', '#FFE3B0'], colline: '#5E8C31',
    dessin: `<path d="M34 214v-40" fill="none" stroke-width="9"/><path d="M8 180 34 128l26 52Z" fill="#3C7A3A"/><path d="M13 146 34 98l21 48Z" fill="#4B9447"/><path d="M50 230q0-60 52-60t52 60Z" fill="#4F7A2B"/>
      <path d="M70 176l72 54" fill="none" stroke="#7C4526" stroke-width="12"/><circle cx="102" cy="132" r="35" fill="${PEAU}"/>${yeuxCarte(90, 116, 126)}
      <path d="M66 136q-4 48 36 50 42-2 36-50-8 16-22 14-14-10-28 0-14 2-22-14Z" fill="#B5532A"/><path d="M92 160q10 7 21 0" fill="none"/><path d="M78 114l14-3M112 111l14 3" fill="none" stroke-width="7"/>
      <path d="M50 108q52-18 106 0-10 13-54 13t-52-13Z" fill="#2F6B3A"/><path d="M68 102q2-38 36-34 34 2 32 34-34 11-68 0Z" fill="#2F6B3A"/><path d="M68 100q34 12 68 0" fill="none" stroke="#FFC01F" stroke-width="7"/>
      <path d="M130 96q4-46 32-56 2 40-26 58Z" fill="#E4572E"/><path d="M134 94l18-38" fill="none" stroke-width="3"/>
      <path d="M136 206q32 6 34-28l16-4q2 50-48 46Z" fill="#F4E3C1"/><path d="M168 180l18-6" fill="none" stroke="#FFC01F" stroke-width="7"/>`,
  },
  garde: {
    fond: ['#12264F', '#3E6FB0'], colline: '#1D3B6E',
    dessin: `${etoile(40, 58, 12)}${etoile(78, 40, 8)}<path d="M46 230q0-60 52-60t52 60Z" fill="#8A93A8"/><path d="M98 172v58M70 180q28 14 56 0" fill="none" stroke-width="4"/>
      <circle cx="98" cy="136" r="33" fill="${PEAU}"/>${yeuxCarte(86, 110, 136)}<path d="M76 154q12-11 22 0 10-11 22 0-10 10-22 3-12 7-22-3Z" fill="#59617A"/>
      <path d="M58 124q-2-56 40-56t40 56q-40-14-80 0Z" fill="#B9C2D6"/><path d="M54 126q44-18 88 0" fill="none" stroke="#FFC01F" stroke-width="10"/><path d="M98 68V44q22 0 26 12-10 14-26 12Z" fill="#E4572E"/>
      <circle cx="162" cy="166" r="30" fill="#FFE27A" opacity="0.45" stroke="none"/><path d="M150 148h24l5 36h-34Z" fill="#FFD23F"/><path d="M162 156q10 12 0 20-10-8 0-20Z" fill="#FF7A00" stroke-width="3"/><path d="M146 148h32l-8-12h-16ZM142 184h40v8h-40ZM162 136v-9" fill="#33224F"/><path d="M138 204q12-4 20-14" fill="none" stroke="${PEAU}" stroke-width="13"/>
      <path d="M26 172q18 2 27-9 9 11 27 9 2 44-27 58-29-14-27-58Z" fill="#2F6BFF"/><path d="M53 180v32M39 194h28" fill="none" stroke="#fff" stroke-width="8"/>`,
  },
  bouffon: {
    fond: ['#FF4F8B', '#FFC3D8'], colline: '#8A4DFF',
    dessin: `<circle cx="34" cy="150" r="8" fill="#FFC01F"/><path d="M164 60l16 5-5 16-16-5Z" fill="#19C37D"/><path d="M26 66l14-7 7 14-14 7Z" fill="#3E9BFF"/>
      <path d="M46 230q0-58 54-58v58Z" fill="#FFC01F"/><path d="M154 230q0-58-54-58v58Z" fill="#17A3A3"/><path d="M58 182l18 22 24-20 24 20 18-22-42-14Z" fill="#fff"/>
      <path d="M100 98q-37 0-37 36t37 38Z" fill="#fff"/><path d="M100 98q37 0 37 36t-37 38Z" fill="${PEAU}"/>
      <path d="M84 118v18M76 127h16" fill="none" stroke-width="4"/>${yeuxCarte(118, 118, 128)}<path d="M108 114q10-7 20 0" fill="none"/><circle cx="100" cy="140" r="8" fill="#F2353F"/><path d="M78 148q22 26 44 0" fill="#7A1F3D"/>
      <path d="M100 104Q70 66 34 84q-14 20-8 32 24-22 40 8 14-18 34-20Z" fill="#17A3A3"/><path d="M100 104q30-38 66-20 14 20 8 32-24-22-40 8-14-18-34-20Z" fill="#FFC01F"/><path d="M76 98Q74 58 100 40q26 18 24 58-24 12-48 0Z" fill="#8A4DFF"/>
      <circle cx="27" cy="122" r="9" fill="#FFE27A"/><circle cx="173" cy="122" r="9" fill="#FFE27A"/><circle cx="100" cy="38" r="9" fill="#FFE27A"/>`,
  },
};

const NOMS_CARTES = {
  villageois: 'Villageois', loup: 'Loup', voyante: 'Voyante', sorciere: 'Sorcière', chasseur: 'Chasseur', garde: 'Garde de nuit', bouffon: 'Bouffon',
};

let numeroCarte = 0;

function carteVillage(role) {
  const { fond, colline, dessin } = ILLUSTRATIONS[role];
  const n = `cv${++numeroCarte}`;
  return `<svg class="ve-svg" viewBox="0 0 200 280" role="img" aria-label="${NOMS_CARTES[role]}">
    <defs><linearGradient id="${n}" x2="0" y2="1"><stop stop-color="${fond[0]}"/><stop offset="1" stop-color="${fond[1]}"/></linearGradient>
      <clipPath id="${n}c"><rect x="12" y="12" width="176" height="216" rx="12"/></clipPath></defs>
    <rect x="3" y="3" width="194" height="274" rx="22" fill="#FFF8E2" ${TRAIT_CARTE}/>
    <g clip-path="url(#${n}c)"><rect x="12" y="12" width="176" height="216" fill="url(#${n})"/><path d="M0 214q56-30 110-10t90-8v40H0Z" fill="${colline}"/><g ${TRAIT_CARTE}>${dessin}</g></g>
    <rect x="12" y="12" width="176" height="216" rx="12" fill="none" ${TRAIT_CARTE}/>
    <text x="100" y="262" text-anchor="middle" font-size="${NOMS_CARTES[role].length > 10 ? 25 : 30}" fill="${CONTOUR}">${NOMS_CARTES[role]}</text>
  </svg>`;
}

// Le dos : la nuit, un toit, et deux yeux qui ne dorment pas.
function dosVillage() {
  const n = `cv${++numeroCarte}`;
  const etoiles = [[40, 44, 9], [92, 34, 6], [158, 98, 8], [34, 112, 6], [120, 64, 5]].map((place) => etoile(...place)).join('');
  return `<svg class="ve-svg" viewBox="0 0 200 280" role="img" aria-label="Carte face cachée">
    <defs><linearGradient id="${n}" x2="0" y2="1"><stop stop-color="#1B1452"/><stop offset="1" stop-color="#4A2E86"/></linearGradient><clipPath id="${n}c"><rect x="14" y="14" width="172" height="252" rx="12"/></clipPath></defs>
    <rect x="3" y="3" width="194" height="274" rx="22" fill="#FFC01F" ${TRAIT_CARTE}/>
    <g clip-path="url(#${n}c)"><rect x="14" y="14" width="172" height="252" fill="url(#${n})"/>${etoiles}
      <path d="M150 34a24 24 0 1 0 16 38 20 20 0 0 1-16-38Z" fill="#FFE9A8" ${TRAIT_CARTE}/>
      <path d="M0 262V206l34-30 30 28 22-44 40 46 30-22 44 32v60Z" fill="#120B33" stroke="none"/>
      <g stroke="none" fill="#FFD23F"><path d="M26 210h12v16H26ZM118 222h12v16h-12ZM160 224h12v16h-12Z"/><ellipse cx="80" cy="196" rx="7" ry="5"/><ellipse cx="98" cy="196" rx="7" ry="5"/></g>
      <g fill="#120B33" stroke="none"><circle cx="80" cy="196" r="2.6"/><circle cx="98" cy="196" r="2.6"/></g></g>
    <rect x="14" y="14" width="172" height="252" rx="12" fill="none" ${TRAIT_CARTE}/>
  </svg>`;
}

// Une carte qui se retourne : le dos devant, la face derrière. La classe « montre » la retourne.
function carteARetourner(role) {
  const element = creer('div', 've-carte');
  element.innerHTML = `<div class="ve-pivot"><div class="ve-dos">${dosVillage()}</div><div class="ve-face">${role ? carteVillage(role) : ''}</div></div>`;
  return element;
}
