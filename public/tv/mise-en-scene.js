// Les moments forts sur la TV : dernière manche, dépassements au classement, confettis.
// Affichage seulement. Opacité, déplacements et rotations uniquement, pour le stick.

// ---------- Confettis ----------

const COULEURS_CONFETTIS = ['#FF4F8B', '#FFC01F', '#2F6BFF', '#17A34A', '#FF7A00', '#8A4DFF'];
const NOMBRE_CONFETTIS = 44;

function lancerConfettis(delaiS = 0) {
  const zone = document.getElementById('confettis');
  zone.replaceChildren(...Array.from({ length: NOMBRE_CONFETTIS }, (_, index) => {
    const papier = document.createElement('i');
    const hasard = Math.random;
    papier.style.cssText = `left:${hasard() * 1900}px;background:${COULEURS_CONFETTIS[index % COULEURS_CONFETTIS.length]};`
      + `--derive:${Math.round(hasard() * 400 - 200)}px;--tours:${Math.round(hasard() * 1400 - 700)}deg;`
      + `animation-delay:${(delaiS + hasard() * 0.9).toFixed(2)}s;animation-duration:${(2.4 + hasard() * 1.8).toFixed(2)}s`;
    return papier;
  }));
}

function rangerConfettis() {
  document.getElementById('confettis').replaceChildren();
}

// ---------- Dernière manche ----------

let derniereAnnoncee = '';

// Un bandeau traverse l'écran au début de la dernière manche d'un jeu qui les compte.
function annoncerDerniereManche(salle, nouvelleEtape) {
  const bandeau = document.getElementById('derniere-manche');
  if (salle.etat !== 'partie') {
    bandeau.hidden = true;
    return;
  }
  const { numero, total } = salle.etatMode;
  const cle = `${salle.code}:${salle.numeroPartie}`;
  if (!nouvelleEtape || numero !== total || !(total >= 3) || derniereAnnoncee === cle) return;
  derniereAnnoncee = cle;
  if (premierEtatRecu) return;
  bandeau.hidden = false;
  bandeau.classList.remove('passe');
  void bandeau.offsetWidth;
  bandeau.classList.add('passe');
  jouerSon('roulement');
  intervenir(salle, 'derniereManche', `${cle}:derniere`, {});
}

// ---------- Dépassements ----------

// Chaque ligne part de la place qu'elle avait à la manche d'avant, puis glisse à la nouvelle,
// une fois les scores montés. Les lignes sont déjà dans l'ordre final : seul l'affichage bouge.
function animerDepassements(ecran, echelle) {
  for (const liste of ecran.querySelectorAll('.classement')) {
    const lignes = [...liste.children].filter((ligne) => ligne.dataset.rangAvant);
    if (lignes.length < 2 || lignes.length !== liste.children.length) continue;
    const avant = [...lignes].sort((a, b) => a.dataset.rangAvant - b.dataset.rangAvant);
    const places = lignes.map((ligne) => ligne.getBoundingClientRect());
    const delai = (parseFloat(getComputedStyle(liste).animationDelay) || 0) * 1000 + DUREE_COMPTEUR_MS;
    lignes.forEach((ligne, index) => {
      const depart = places[avant.indexOf(ligne)];
      const x = (depart.left - places[index].left) / echelle;
      const y = (depart.top - places[index].top) / echelle;
      if (!x && !y) return;
      ligne.style.position = 'relative';
      ligne.style.zIndex = x > 0 || y > 0 ? 1 : 0;
      ligne.animate(
        [{ transform: `translate(${x}px, ${y}px)` }, { transform: 'none' }],
        { duration: 700, delay: delai, easing: 'cubic-bezier(0.3, 1.3, 0.6, 1)', fill: 'backwards' },
      );
    });
  }
}

// ---------- Réactions des téléphones ----------

const REACTIONS_MAX = 12;

// L'animal du joueur s'envole avec son émoji, sur le bord gauche : le jeu reste lisible.
socket.on('tv:reaction', ({ couleur, numero }) => {
  const zone = document.getElementById('reactions');
  if (zone.children.length >= REACTIONS_MAX) return;
  const bulle = document.createElement('div');
  bulle.innerHTML = animalSvg(couleur, ['ravi', 'ravi', 'surpris', 'depite', 'ravi', 'endormi'][numero]);
  bulle.append(texte('emoji', REACTIONS[numero]));
  bulle.style.left = `${10 + Math.random() * 120}px`;
  bulle.addEventListener('animationend', () => bulle.remove());
  zone.append(bulle);
});
