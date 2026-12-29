// Un dé dessiné en SVG, vu sur la TV et sur les téléphones. Le 1 (paco, joker) porte une étoile.

const POINTS_DE = {
  2: [[28, 28], [72, 72]],
  3: [[26, 26], [50, 50], [74, 74]],
  4: [[28, 28], [72, 28], [28, 72], [72, 72]],
  5: [[27, 27], [73, 27], [50, 50], [27, 73], [73, 73]],
  6: [[28, 24], [72, 24], [28, 50], [72, 50], [28, 76], [72, 76]],
};

// valeur 1 à 6, ou null pour un dé caché.
function deSvg(valeur) {
  let dedans = '<text x="50" y="70" font-size="60" text-anchor="middle" font-family="inherit" fill="#fff">?</text>';
  if (valeur === 1) dedans = '<path d="M50 15l10.5 22 24 3-17.7 16.5 4.6 24L50 69 28.6 80.5l4.6-24L15.5 40l24-3z" fill="#FF4F8B" stroke="#1B1035" stroke-width="5" stroke-linejoin="round"/>';
  else if (valeur) dedans = POINTS_DE[valeur].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="10" fill="#1B1035"/>`).join('');
  return `<svg class="de" viewBox="0 0 100 100"><rect x="5" y="5" width="90" height="90" rx="20" fill="${valeur ? '#fff' : '#7A6BA8'}" stroke="#1B1035" stroke-width="7"/>${dedans}</svg>`;
}

const texteEnchere = ({ quantite, valeur }) => `${quantite} × ${valeur === 1 ? 'paco' : valeur}`;
