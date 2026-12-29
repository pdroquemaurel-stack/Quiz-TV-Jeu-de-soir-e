// Dessins au doigt : l'affichage, le même sur la TV et sur les téléphones, et la planche à
// dessin du téléphone (couleurs, épaisseurs, gomme, pot de peinture, annuler, tout effacer).
// Le serveur vérifie et garde les opérations (server/dessin.js).

const FEUILLE = { largeur: 1000, hauteur: 750 };
// La couleur 0 est celle de la feuille : c'est aussi la gomme.
const COULEURS_DESSIN = [
  '#FFFFFF', '#1B1035', '#7A7488', '#C9C4D3', '#F2353F', '#FF7A00', '#FFC01F', '#8BC000',
  '#17A34A', '#00B4C6', '#2F6BFF', '#8A4DFF', '#FF4FA0', '#FFC9A3', '#9A5B34', '#5A2F1A',
];
const EPAISSEURS_DESSIN = [4, 10, 22, 46, 90];

// Dessine une liste d'opérations dans un canvas. La taille interne est fixe : un pot de
// peinture remplit donc la même zone partout.
class Feuille {
  constructor(canvas) {
    this.canvas = canvas;
    canvas.width = FEUILLE.largeur;
    canvas.height = FEUILLE.hauteur;
    this.ctx = canvas.getContext('2d', { willReadFrequently: true });
    this.operations = [];
    this.vider();
  }

  vider() {
    this.ctx.fillStyle = COULEURS_DESSIN[0];
    this.ctx.fillRect(0, 0, FEUILLE.largeur, FEUILLE.hauteur);
  }

  charger(operations) {
    this.operations = structuredClone(operations);
    this.vider();
    for (const operation of this.operations) this.dessiner(operation);
  }

  appliquer(operation) {
    if (operation.t === 'effacer') this.charger([]);
    else if (operation.t === 'annuler') this.charger(this.operations.slice(0, -1));
    else if (operation.t === 'suite') {
      const trait = this.operations.at(-1);
      if (trait?.t !== 'trait') return;
      const debut = trait.p.length - 2;
      trait.p.push(...operation.p);
      this.tracer(trait, debut);
    } else {
      this.operations.push(structuredClone(operation));
      this.dessiner(operation);
    }
  }

  dessiner(operation) {
    if (operation.t === 'pot') this.remplir(operation);
    else this.tracer(operation, 0);
  }

  tracer({ c, e, p }, debut) {
    const { ctx } = this;
    ctx.strokeStyle = COULEURS_DESSIN[c];
    ctx.lineWidth = EPAISSEURS_DESSIN[e];
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.beginPath();
    ctx.moveTo(p[debut], p[debut + 1]);
    // Un simple point : un trait minuscule, arrondi (de longueur nulle, il ne se dessine pas).
    if (p.length === 2) ctx.lineTo(p[0] + 0.01, p[1]);
    for (let i = debut + 2; i < p.length; i += 2) ctx.lineTo(p[i], p[i + 1]);
    ctx.stroke();
  }

  // Remplissage par lignes. La tolérance avale le bord adouci des traits.
  remplir({ c, x, y }) {
    const { largeur, hauteur } = FEUILLE;
    const px = Math.min(x, largeur - 1);
    const py = Math.min(y, hauteur - 1);
    const image = this.ctx.getImageData(0, 0, largeur, hauteur);
    const pixels = image.data;
    const depart = (py * largeur + px) * 4;
    const [r0, v0, b0] = [pixels[depart], pixels[depart + 1], pixels[depart + 2]];
    const [r, v, b] = [1, 3, 5].map((i) => parseInt(COULEURS_DESSIN[c].slice(i, i + 2), 16));
    const vus = new Uint8Array(largeur * hauteur);
    const pareil = (n) => !vus[n] && Math.abs(pixels[n * 4] - r0) + Math.abs(pixels[n * 4 + 1] - v0) + Math.abs(pixels[n * 4 + 2] - b0) < 110;
    const pile = [py * largeur + px];
    const peindre = (n) => {
      vus[n] = 1;
      pixels[n * 4] = r;
      pixels[n * 4 + 1] = v;
      pixels[n * 4 + 2] = b;
    };
    while (pile.length) {
      let n = pile.pop();
      if (!pareil(n)) continue;
      const ligne = Math.floor(n / largeur) * largeur;
      while (n > ligne && pareil(n - 1)) n -= 1;
      let auDessus = false;
      let enDessous = false;
      for (; n < ligne + largeur && pareil(n); n++) {
        peindre(n);
        const haut = n - largeur >= 0 && pareil(n - largeur);
        const bas = n + largeur < vus.length && pareil(n + largeur);
        if (haut && !auDessus) pile.push(n - largeur);
        if (bas && !enDessous) pile.push(n + largeur);
        auDessus = haut;
        enDessous = bas;
      }
    }
    this.ctx.putImageData(image, 0, 0);
  }
}

// La planche à dessin du téléphone, construite dans `zone`. envoyer(operations) reçoit ce qui
// vient d'être dessiné, par petits paquets, pendant que le doigt bouge.
class PlancheADessin {
  constructor(zone, envoyer) {
    this.envoyer = envoyer;
    this.couleur = 1;
    this.epaisseur = 1;
    this.outil = 'crayon';
    this.attente = [];
    zone.classList.add('planche-dessin');
    zone.innerHTML = `<canvas></canvas>
      <div class="outils-dessin">
        <button data-outil="crayon" aria-label="Crayon">✏️</button>
        <button data-outil="pot" aria-label="Pot de peinture">🪣</button>
        <button data-outil="gomme" aria-label="Gomme">🧽</button>
        <button data-geste="annuler" aria-label="Annuler le dernier trait">↩️</button>
        <button data-geste="effacer" aria-label="Tout effacer">🗑️</button>
      </div>
      <div class="epaisseurs-dessin">${EPAISSEURS_DESSIN.map((taille, i) => `<button data-epaisseur="${i}" aria-label="Taille ${i + 1}"><i style="--taille:${Math.max(5, Math.round(taille * 0.36))}px"></i></button>`).join('')}</div>
      <div class="couleurs-dessin">${COULEURS_DESSIN.map((teinte, i) => `<button data-couleur="${i}" style="background:${teinte}" aria-label="Couleur ${i + 1}"></button>`).join('')}</div>`;
    this.zone = zone;
    this.canvas = zone.querySelector('canvas');
    this.feuille = new Feuille(this.canvas);
    zone.addEventListener('click', (evenement) => this.choisir(evenement.target.closest('button')));
    this.canvas.addEventListener('pointerdown', (evenement) => this.poser(evenement));
    this.canvas.addEventListener('pointermove', (evenement) => this.glisser(evenement));
    for (const fin of ['pointerup', 'pointercancel']) this.canvas.addEventListener(fin, () => this.lever());
    this.canvas.addEventListener('touchmove', (evenement) => evenement.preventDefault(), { passive: false });
    setInterval(() => this.vider(), 70);
    this.marquer();
  }

  charger(operations) {
    this.attente = [];
    this.enCours = false;
    this.feuille.charger(operations);
  }

  choisir(bouton) {
    if (!bouton) return;
    const { outil, geste, epaisseur, couleur } = bouton.dataset;
    if (outil) this.outil = outil;
    if (epaisseur) this.epaisseur = Number(epaisseur);
    if (couleur) {
      this.couleur = Number(couleur);
      if (this.outil === 'gomme') this.outil = 'crayon';
    }
    if (geste) this.ajouter({ t: geste });
    this.marquer();
  }

  marquer() {
    for (const bouton of this.zone.querySelectorAll('button')) {
      const { outil, epaisseur, couleur } = bouton.dataset;
      bouton.classList.toggle('choisi', outil === this.outil || epaisseur === String(this.epaisseur)
        || (couleur === String(this.couleur) && this.outil !== 'gomme'));
    }
    this.zone.style.setProperty('--encre', COULEURS_DESSIN[this.couleur]);
  }

  position({ clientX, clientY }) {
    const cadre = this.canvas.getBoundingClientRect();
    const borner = (valeur, max) => Math.round(Math.min(max, Math.max(0, valeur)));
    return [
      borner(((clientX - cadre.left) / cadre.width) * FEUILLE.largeur, FEUILLE.largeur),
      borner(((clientY - cadre.top) / cadre.height) * FEUILLE.hauteur, FEUILLE.hauteur),
    ];
  }

  // Dessine tout de suite ici, et garde l'opération pour le prochain envoi.
  ajouter(operation) {
    this.feuille.appliquer(operation);
    const derniere = this.attente.at(-1);
    if (operation.t === 'suite' && (derniere?.t === 'suite' || derniere?.t === 'trait')) derniere.p.push(...operation.p);
    else this.attente.push(structuredClone(operation));
  }

  poser(evenement) {
    evenement.preventDefault();
    if (this.enCours) return;
    const [x, y] = this.position(evenement);
    if (this.outil === 'pot') {
      this.ajouter({ t: 'pot', c: this.couleur, x, y });
      return;
    }
    this.canvas.setPointerCapture?.(evenement.pointerId);
    this.enCours = true;
    this.doigt = evenement.pointerId;
    this.dernier = [x, y];
    this.ajouter({ t: 'trait', c: this.outil === 'gomme' ? 0 : this.couleur, e: this.epaisseur, p: [x, y] });
  }

  glisser(evenement) {
    if (!this.enCours || evenement.pointerId !== this.doigt) return;
    const [x, y] = this.position(evenement);
    if (Math.hypot(x - this.dernier[0], y - this.dernier[1]) < 4) return;
    this.dernier = [x, y];
    this.ajouter({ t: 'suite', p: [x, y] });
  }

  lever() {
    this.enCours = false;
  }

  vider() {
    if (this.attente.length === 0) return;
    this.envoyer(this.attente);
    this.attente = [];
  }
}
