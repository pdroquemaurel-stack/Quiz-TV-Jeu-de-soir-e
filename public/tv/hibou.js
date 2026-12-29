// Barnabé, le hibou : son dessin (SVG), ses expressions, ses gestes et sa vie de tous les
// instants. Tout bouge avec transform et opacity, sur de petites surfaces, pour le Mi TV Stick.

// Une expression, ce sont quelques positions. paupiere : du haut, −32 ouverte, 0 à demi, 13
// fermée. basse : du bas, 26 ouverte, 9 pour un sourire. sourcil : degrés, + fâché, − étonné.
// regard : déplacement des iris. pupille : échelle.
const HUMEURS_HIBOU = {
  neutre: {},
  ravi: { basse: 9, sourcil: -10, hauteurSourcil: -11, pupille: 1.3, joues: 1 },
  fier: { paupiere: -12, basse: 14, sourcil: -4, hauteurSourcil: -6, regard: [0, -4], joues: 0.6 },
  blase: { paupiere: -5, sourcil: 0, hauteurSourcil: 6, regard: [5, 3], pupille: 0.9 },
  surpris: { sourcil: -10, hauteurSourcil: -13, pupille: 0.62, bec: 7 },
  sournois: { paupiere: -9, basse: 15, sourcil: 17, hauteurSourcil: 7, regard: [7, 1] },
  triste: { paupiere: -14, sourcil: -20, hauteurSourcil: -1, regard: [-2, 6], pupille: 1.2, larme: true },
  endormi: { paupiere: 13, basse: 9, sourcil: -3, hauteurSourcil: 5, dodo: true },
};

// Ce qu'il fait en prenant la parole, une fois : voir les @keyframes de hibou.css.
const GESTES_HIBOU = ['saluer', 'applaudir', 'sauter', 'sursaut', 'hausser', 'montrer', 'chercher', 'soupirer', 'ricaner'];

// Chaque dessin a ses propres dégradés : ceux d'un écran caché ne s'affichent pas ailleurs.
let numeroHibou = 0;

function hibouSvg(humeur = 'neutre', geste = '') {
  const {
    paupiere = -32, basse = 26, sourcil = 4, hauteurSourcil = 0, regard = [0, 0], pupille = 1, bec = 0, joues = 0, larme = false, dodo = false,
  } = HUMEURS_HIBOU[humeur];
  const n = `hb${++numeroHibou}`;
  const style = `--paupiere:${paupiere}px;--basse:${basse}px;--sourcil:${sourcil}deg;--haut-sourcil:${hauteurSourcil}px;`
    + `--regard-x:${regard[0]}px;--regard-y:${regard[1]}px;--pupille:${pupille};--bec:${bec}px;--joues:${joues}`;
  return `<svg class="hibou hibou-${humeur} ${geste && `geste-${geste}`}" style="${style}" viewBox="-14 0 268 256" role="img" aria-label="Barnabé le hibou">
    <defs>${degradesHibou(n)}</defs>
    <ellipse class="hb-ombre" cx="120" cy="246" rx="66" ry="8" fill="${CONTOUR}" opacity="0.18"/>
    <g class="hb-saut"><g class="hb-souffle" stroke="${CONTOUR}" stroke-width="5" stroke-linejoin="round" stroke-linecap="round">
      ${corpsHibou(n)}
      <g class="hb-geste-tete"><g class="hb-tete">${teteHibou(n)}</g></g>
    </g></g>
    ${larme ? '<path class="hb-larme" d="M70 112q-9 13 0 19q9-6 0-19Z" fill="#6CC5FF" stroke="#1B1035" stroke-width="3"/>' : ''}
    ${dodo ? '<g class="hb-dodo" fill="none" stroke="#1B1035" stroke-width="6" stroke-linecap="round" stroke-linejoin="round"><path d="M196 40h16l-16 18h16"/><path d="M218 12h12l-12 14h12"/></g>' : ''}
  </svg>`;
}

const degrade = (id, centre, ...couleurs) => `<radialGradient id="${id}" cx="${centre[0]}" cy="${centre[1]}" r="0.8">
  ${couleurs.map((couleur, i) => `<stop offset="${i / (couleurs.length - 1)}" stop-color="${couleur}"/>`).join('')}</radialGradient>`;

// La lumière vient d'en haut à gauche.
const degradesHibou = (n) => [
  degrade(`${n}-plume`, [0.35, 0.2], '#D08B55', '#A15F36', '#6A3820'),
  degrade(`${n}-tete`, [0.38, 0.15], '#DB9A62', '#AC683C', '#74401F'),
  degrade(`${n}-aile`, [0.4, 0.15], '#A9663A', '#7C4526', '#4F2814'),
  degrade(`${n}-ventre`, [0.42, 0.2], '#FFF8E2', '#FBE3B4', '#DDAE73'),
  degrade(`${n}-disque`, [0.45, 0.3], '#FFF1D2', '#F3D09B', '#D29A5F'),
  degrade(`${n}-oeil`, [0.4, 0.3], '#FFFFFF', '#FFFDF5', '#DCD3EA'),
  degrade(`${n}-iris`, [0.45, 0.7], '#FFE27A', '#FFB21F', '#D9720B'),
  degrade(`${n}-bec`, [0.35, 0.15], '#FFE68A', '#FFC01F', '#E98A0C'),
  degrade(`${n}-noeud`, [0.4, 0.15], '#FF8DB5', '#FF4F8B', '#C92B66'),
  ...[88, 152].map((cx) => `<clipPath id="${n}-c${cx}"><circle cx="${cx}" cy="82" r="25"/></clipPath>`),
].join('');

function corpsHibou(n) {
  const aile = `<g class="hb-aile"><path d="M66 124C34 134 14 176 30 222q12-2 19-11q7 5 15-2q6 1 11-10C84 178 86 146 66 124Z" fill="url(#${n}-aile)"/>
    <path d="M49 211Q45 186 54 160M64 209Q62 188 68 166" fill="none" stroke-width="3.5" opacity="0.55"/>
    <path d="M58 138Q36 154 33 184" fill="none" stroke="#E0A46C" stroke-width="5" opacity="0.55"/></g>`;
  const patte = (x) => `<path d="M${x - 13} 243q1-11 9-11q3-4 8 0q9 0 9 11q-6 4-9-1q-4 5-8 0q-4 5-9 1Z" fill="url(#${n}-bec)" stroke-width="4"/>`;
  // Le duvet du ventre : de petites plumes en écailles.
  const ecailles = [[96, 172], [120, 176], [144, 172], [108, 192], [132, 192], [97, 209], [120, 212], [143, 209]]
    .map(([x, y]) => `M${x - 8} ${y}q8 9 16 0`).join('');
  return `<path d="M96 222q24 26 48 0l-6 24h-36Z" fill="url(#${n}-aile)"/>${patte(97)}${patte(141)}
    <path d="M120 96C172 96 196 134 192 184C189 222 160 238 120 238C80 238 51 222 48 184C44 134 68 96 120 96Z" fill="url(#${n}-plume)"/>
    <ellipse cx="120" cy="186" rx="48" ry="46" fill="url(#${n}-ventre)" stroke-width="3.5"/>
    <path d="${ecailles}" fill="none" stroke="#C98F54" stroke-width="3.5"/>
    <g class="hb-aile-gauche">${aile}</g><g transform="translate(240) scale(-1 1)"><g class="hb-aile-droite">${aile}</g></g>
    <g class="hb-noeud"><path d="M120 148Q96 128 88 136Q82 150 88 164Q98 170 120 150Q142 170 152 164Q158 150 152 136Q144 128 120 148Z" fill="url(#${n}-noeud)"/>
      <path d="M100 146l9 3M140 146l-9 3" stroke-width="3" opacity="0.6"/><rect x="111" y="140" width="18" height="19" rx="7" fill="url(#${n}-noeud)"/></g>`;
}

function teteHibou(n) {
  const oeil = (cx) => `<circle cx="${cx}" cy="82" r="25" fill="url(#${n}-oeil)" stroke="none"/>
    <g clip-path="url(#${n}-c${cx})" stroke="none"><g class="hb-regard"><g class="hb-iris">
        <circle cx="${cx}" cy="82" r="17.5" fill="url(#${n}-iris)"/><circle class="hb-pupille" cx="${cx}" cy="82" r="10.5" fill="${CONTOUR}"/>
        <circle cx="${cx - 6}" cy="75" r="5" fill="#fff"/><circle cx="${cx + 6}" cy="89" r="2.4" fill="#fff" opacity="0.8"/></g></g>
      <path class="hb-basse" d="M${cx - 28} 140h56V92q-28-15-56 0Z" fill="#E3B27A" stroke="${CONTOUR}" stroke-width="4"/>
      <path class="hb-paupiere" d="M${cx - 28} 10h56v73q-28 9-56 0Z" fill="#C58450" stroke="${CONTOUR}" stroke-width="4"/></g>
    <circle cx="${cx}" cy="82" r="25" fill="none"/>`;
  return `<path d="M48 88C45 62 43 38 32 14C58 16 80 28 92 40Q120 32 148 40C160 28 182 16 208 14C197 38 195 62 192 88C194 124 162 141 120 141C78 141 46 124 48 88Z" fill="url(#${n}-tete)"/>
    <path d="M45 28q15 5 27 17M195 28q-15 5-27 17" fill="none" stroke="#4F2814" stroke-width="6" opacity="0.6"/>
    <path d="M104 44l5 11M120 42v13M136 44l-5 11" fill="none" stroke="#4F2814" stroke-width="5" opacity="0.6"/>
    <path d="M120 70C108 46 58 44 54 84C52 114 88 126 120 112C152 126 188 114 186 84C182 44 132 46 120 70Z" fill="url(#${n}-disque)" stroke-width="3.5"/>
    <g class="hb-joues" fill="#FF7A9E" stroke="none"><ellipse cx="66" cy="110" rx="11" ry="7"/><ellipse cx="174" cy="110" rx="11" ry="7"/></g>
    ${oeil(88)}${oeil(152)}
    <g class="hb-sourcil gauche"><path d="M58 58Q80 36 112 56Q84 49 58 58Z" fill="#4F2814" stroke-width="4"/></g>
    <g class="hb-sourcil droit"><path d="M182 58Q160 36 128 56Q156 49 182 58Z" fill="#4F2814" stroke-width="4"/></g>
    <path d="M110 101Q120 97 130 101Q130 119 120 126Q110 119 110 101Z" fill="#7A1F3D" stroke-width="4"/>
    <g class="hb-bec-bas"><path d="M112 108Q120 113 128 108Q127 120 120 125Q113 120 112 108Z" fill="#E98A0C" stroke-width="4"/></g>
    <path d="M106 95Q120 82 134 95Q133 111 120 120Q107 111 106 95Z" fill="url(#${n}-bec)"/>
    <path d="M114 94q4-3 8-2" fill="none" stroke="#fff" stroke-width="3.5" opacity="0.8"/>`;
}

// ---------- La vie de tous les instants ----------

const hasardEntre = (min, max) => min + Math.random() * (max - min);
const hibouxVisibles = () => [...document.querySelectorAll('.hibou')].filter((hibou) => hibou.getClientRects().length > 0);

// Un clignement toutes les 1,5 à 6 s, jamais au même rythme ; parfois deux de suite.
function cligner() {
  for (const hibou of hibouxVisibles()) {
    hibou.classList.add('cligne');
    setTimeout(() => hibou.classList.remove('cligne'), 130);
  }
  setTimeout(cligner, Math.random() < 0.18 ? 280 : hasardEntre(1500, 6000));
}

// Il penche la tête et regarde ailleurs, puis revient à ce qu'il faisait.
function bougerLaTete() {
  for (const hibou of hibouxVisibles()) {
    if (hibou.classList.contains('hibou-endormi')) continue;
    const auRepos = Math.random() < 0.4;
    const vers = auRepos ? 0 : hasardEntre(-1, 1);
    hibou.style.setProperty('--tete', `${(vers * 9).toFixed(1)}deg`);
    hibou.style.setProperty('--tete-x', `${(vers * 5).toFixed(1)}px`);
    hibou.style.setProperty('--coup-oeil', `${(vers * 6).toFixed(1)}px`);
  }
  setTimeout(bougerLaTete, hasardEntre(1800, 5200));
}

// Le bec s'ouvre et se ferme tant qu'il parle : le temps de lire sa phrase, ou celui de sa voix.
const dureeDeParole = (texte) => Math.min(5000, 700 + texte.length * 45);

function faireBougerLeBec(hibou, dureeMs) {
  clearTimeout(Number(hibou.dataset.parole));
  hibou.classList.add('parle');
  hibou.dataset.parole = setTimeout(() => hibou.classList.remove('parle'), dureeMs);
}

// Rejoue un geste sur un hibou déjà affiché.
function faireGeste(hibou, geste) {
  hibou.classList.remove(...GESTES_HIBOU.map((nom) => `geste-${nom}`));
  void hibou.getBoundingClientRect();
  hibou.classList.add(`geste-${geste}`);
}

cligner();
bougerLaTete();
