// Le décor du plateau, à la TV et au téléphone : un monde de couleur par famille de jeux
// (les familles de server/fiches.js), et les projecteurs. Les couleurs sont dans theme.css.

const MONDES = {
  culture: ['quiz', 'estimation', 'geoquiz', 'qui-suis-je', 'dans-l-ordre', 'wiki-course'],
  vitesse: ['rafale', 'suite-infernale', 'plus-ou-moins', 'vrai-faux', 'le-compte-est-bon', 'mot-le-plus-long', 'petit-bac'],
  bluff: ['bluff', 'undercover', 'menteur', 'deux-verites', 'defi-encheres', 'village-endormi'],
  rire: ['qui-de-nous', 'meme-reponse', 'sondage', 'legende', 'rebus', 'chapeau'],
  mots: ['dessin', 'telephone-dessine', 'mot-interdit'],
  musique: ['blind-test', 'nuancier', 'cherche-trouve'],
};

// Hors d'un jeu, ou pour un jeu inconnu : le violet de la soirée.
const mondeDuJeu = (mode) => Object.keys(MONDES).find((monde) => MONDES[monde].includes(mode)) ?? 'soiree';

const PROJECTEURS = `<svg viewBox="0 0 1920 1080" preserveAspectRatio="none" aria-hidden="true">
  <defs>
    <linearGradient id="faisceau" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff" stop-opacity=".16"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></linearGradient>
    <radialGradient id="sol"><stop offset="0" stop-color="#fff" stop-opacity=".22"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></radialGradient>
  </defs>
  <path d="M250-20h80L900 1080H60Z" fill="url(#faisceau)"/><path d="M1590-20h80l190 1100h-840Z" fill="url(#faisceau)"/>
  <path d="M920-20h80l330 1100H590Z" fill="url(#faisceau)" opacity=".55"/><ellipse cx="960" cy="1060" rx="1150" ry="190" fill="url(#sol)"/>
</svg>`;

function poserDecor() {
  const decor = document.createElement('div');
  decor.className = 'decor';
  decor.innerHTML = PROJECTEURS;
  document.body.prepend(decor);
}

// L'ancien décor garde ses couleurs et s'efface par-dessus le nouveau.
function changerMonde(monde) {
  if (document.body.dataset.monde === monde) return;
  document.querySelector('.decor.ancien')?.remove();
  const decor = document.querySelector('.decor');
  const ancien = decor.cloneNode(true);
  ancien.dataset.monde = document.body.dataset.monde ?? 'soiree';
  ancien.classList.add('ancien');
  ancien.addEventListener('animationend', () => ancien.remove());
  decor.after(ancien);
  document.body.dataset.monde = monde;
}

poserDecor();
