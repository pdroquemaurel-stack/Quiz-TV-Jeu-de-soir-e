// La grande expédition sur la TV (docs/aventure.md) : Barnabé, la roue, l'explication,
// la carte et la cérémonie. Affichage seulement : tout vient de salle:etat.

// ---------- Barnabé ----------

const HIBOU = `<svg viewBox="0 0 100 108" role="img" aria-label="Barnabé le hibou"><g stroke="${CONTOUR}" stroke-width="4" stroke-linejoin="round"><path d="M16 40 14 8 38 24Q50 19 62 24L86 8 84 40Q93 100 50 104 7 100 16 40Z" fill="#9A5B34"/><ellipse cx="50" cy="80" rx="23" ry="19" fill="#FFF1CC"/><circle cx="33" cy="45" r="17" fill="#fff"/><circle cx="67" cy="45" r="17" fill="#fff"/><path d="M41 57h18L50 72Z" fill="#FFC01F"/><path d="M50 92 34 83v19ZM50 92l16-9v19Z" fill="#FF4F8B"/></g><g fill="${CONTOUR}"><circle cx="35" cy="46" r="6"/><circle cx="65" cy="46" r="6"/></g></svg>`;

let repliques = null;
const dejaDites = new Set();
// Une réplique par écran : la même tant que la clé ne change pas.
const repliqueDeLaCle = new Map();

fetch('/animateur.json')
  .then((reponse) => reponse.json())
  .then((donnees) => { repliques = donnees; })
  .catch(() => { /* sans répliques, Barnabé se tait et le jeu continue */ });

function choisirReplique(moment, cle, valeurs) {
  const identifiant = `${moment}:${cle}`;
  if (!repliqueDeLaCle.has(identifiant)) {
    const toutes = repliques.moments[moment];
    const neuves = toutes.filter((phrase) => !dejaDites.has(phrase));
    const choix = neuves.length ? neuves : toutes;
    const phrase = choix[Math.floor(Math.random() * choix.length)];
    dejaDites.add(phrase);
    repliqueDeLaCle.set(identifiant, { phrase, nouvelle: true });
  }
  const replique = repliqueDeLaCle.get(identifiant);
  return {
    texte: replique.phrase.replace(/\{(\w+)\}/g, (_, nom) => valeurs[nom] ?? ''),
    nouvelle: replique.nouvelle,
    lue: () => { replique.nouvelle = false; },
  };
}

// Remplit l'emplacement de l'écran. Bavard : les répliques ; discret et muet : rien ici.
function faireParler(idEmplacement, salle, moment, cle, valeurs = {}) {
  const emplacement = document.getElementById(idEmplacement);
  const parle = salle.animateur === 'bavard' && repliques?.moments[moment];
  emplacement.hidden = !parle;
  if (!parle) return;
  const replique = choisirReplique(moment, cle, valeurs);
  if (replique.nouvelle) {
    replique.lue();
    emplacement.innerHTML = `${HIBOU}<p></p>`;
    jouerSon('blabla', { dans: 0.7 });
  }
  if (!emplacement.firstChild) emplacement.innerHTML = `${HIBOU}<p></p>`;
  emplacement.querySelector('p').textContent = replique.texte;
}

const valeursDe = (joueur) => ({ pseudo: joueur.pseudo, animal: nomAnimal(joueur.couleur) });

// ---------- Salle d'attente ----------

let dernierArrivant = null;
let idsConnus = [];

function animerLobby(salle) {
  const nouveaux = salle.joueurs.filter((joueur) => !idsConnus.includes(joueur.id));
  if (nouveaux.length) dernierArrivant = nouveaux.at(-1).id;
  idsConnus = salle.joueurs.map((joueur) => joueur.id);
  const absent = salle.joueurs.find((joueur) => !joueur.connecte);
  const arrivant = salle.joueurs.find((joueur) => joueur.id === dernierArrivant);
  const main = document.querySelector('main[data-ecran="lobby"]');
  main.classList.toggle('charge', salle.joueurs.length > 4);
  if (absent) faireParler('barnabe-lobby', salle, 'deconnexion', absent.id, valeursDe(absent));
  else if (arrivant) faireParler('barnabe-lobby', salle, 'arrivee', arrivant.id, valeursDe(arrivant));
  else faireParler('barnabe-lobby', salle, 'salleVide', 'vide');
  main.querySelector('.attente').hidden = salle.animateur === 'bavard';
}

socket.on('tv:coucou', (joueurId) => {
  const etiquette = document.querySelector(`#liste-joueurs li[data-id="${joueurId}"]`);
  if (!etiquette) return;
  etiquette.classList.remove('nouveau', 'coucou');
  void etiquette.offsetWidth;
  etiquette.classList.add('coucou');
  jouerSon('arrivee');
});

// ---------- Roue et explication ----------

const TEINTES_ROUE = ['#FF7A00', '#FF4FA0', '#8A4DFF', '#00B4C6', '#19C37D', '#FFC01F'];
let annonceDessinee = '';

function quartier(index, total) {
  const angle = (i) => ((i * 360) / total - 180 / total) * (Math.PI / 180);
  const point = (i) => `${(400 * Math.sin(angle(i))).toFixed(1)} ${(-400 * Math.cos(angle(i))).toFixed(1)}`;
  return `M0 0L${point(index)}A400 400 0 0 1 ${point(index + 1)}Z`;
}

// Le nom suit le rayon : lisible quelle que soit sa longueur.
function dessinerRoue(quartiers) {
  if (quartiers.length === 1) {
    return `<circle r="400" fill="${TEINTES_ROUE[0]}" stroke="${CONTOUR}" stroke-width="10"/><text y="-200" class="nom-quartier">${quartiers[0].nom}</text>`;
  }
  return quartiers.map(({ nom }, index) => `<path d="${quartier(index, quartiers.length)}" fill="${TEINTES_ROUE[index % TEINTES_ROUE.length]}" stroke="${CONTOUR}" stroke-width="10"/>`
    + `<g transform="rotate(${(index * 360) / quartiers.length - 90})"><text x="232" y="14" class="nom-quartier">${nom.replace(/^Le défi des /, '').replace('Le compte est bon', 'Le compte').replace('Mot le plus long', 'Mot long')}</text></g>`).join('')
    + `<circle r="52" fill="#fff" stroke="${CONTOUR}" stroke-width="10"/>`;
}

function afficherRoue(salle) {
  const annonce = salle.annonceVue;
  const roue = document.getElementById('roue');
  document.getElementById('roue-jeu').textContent = annonce.jeu.nom;
  faireParler('barnabe-roue', salle, 'roue', annonce.numero);
  if (annonceDessinee === `roue:${annonce.numero}`) return;
  annonceDessinee = `roue:${annonce.numero}`;

  const total = annonce.quartiers.length;
  const tire = annonce.quartiers.findIndex((jeu) => jeu.id === annonce.jeu.id);
  roue.innerHTML = dessinerRoue(annonce.quartiers);
  // La roue finit avec le jeu tiré sous la flèche, puis son nom apparaît.
  roue.style.transition = 'none';
  roue.style.transform = 'rotate(0deg)';
  void roue.getBoundingClientRect();
  roue.style.transition = '';
  roue.style.transform = `rotate(${1800 - (tire * 360) / total}deg)`;
  const nom = document.getElementById('roue-jeu');
  nom.classList.remove('reveler');
  void nom.offsetWidth;
  nom.classList.add('reveler');
  jouerSon('roue');
}

function afficherExplication(salle) {
  const annonce = salle.annonceVue;
  document.getElementById('explication-titre').textContent = annonce.jeu.nom;
  const cartes = repliques?.regles[annonce.jeu.id] ?? [salle.modeChoisi.regleCourte];
  document.getElementById('explication-cartes').replaceChildren(...cartes.map((regle) => {
    const carte = document.createElement('li');
    carte.textContent = regle;
    return carte;
  }));
  document.getElementById('explication-prets').replaceChildren(...salle.joueurs
    .filter((joueur) => joueur.connecte)
    .map((joueur) => {
      const element = document.createElement('li');
      const pret = annonce.prets.includes(joueur.id);
      const tete = pastille(joueur.couleur);
      if (pret) tete.classList.add('ravi');
      element.classList.toggle('pret', pret);
      element.append(tete, texte('pseudo', pret ? `${joueur.pseudo} ✓` : joueur.pseudo));
      return element;
    }));
  lancerChrono(document.getElementById('explication-chrono'), annonce.tempsRestantMs);
}

function afficherAnnonce(salle) {
  const etape = salle.annonceVue.etape;
  afficherEcran(etape === 'roue' ? 'roue' : 'explication');
  if (etape === 'roue') afficherRoue(salle);
  else afficherExplication(salle);
}

// ---------- Carte ----------

const LARGEUR_CARTE = 1760;
const HAUTEUR_CARTE = 500;

// Les cases en serpentin : de gauche à droite en bas, puis de droite à gauche en haut.
function positionsCases(objectif) {
  const total = objectif + 1;
  const parRang = Math.ceil(total / 2);
  const pas = (LARGEUR_CARTE - 240) / Math.max(1, parRang - 1);
  return Array.from({ length: total }, (_, index) => {
    const haut = index >= parRang;
    const rang = haut ? parRang * 2 - 1 - index : index;
    const vague = rang % 2 ? -30 : 30;
    return { x: 120 + rang * pas, y: (haut ? 170 : 420) + vague };
  });
}

function dessinerCases(positions) {
  const chemin = positions.map((p, i) => `${i ? 'L' : 'M'}${p.x} ${p.y}`).join('');
  const cases = positions.map((p, index) => {
    const arrivee = index === positions.length - 1;
    const fond = arrivee ? '#FF4F8B' : '#fff';
    const libelle = arrivee ? '★' : index;
    return `<circle cx="${p.x}" cy="${p.y}" r="46" fill="${fond}" stroke="${CONTOUR}" stroke-width="8"/>`
      + `<text x="${p.x}" y="${p.y + 15}" class="numero-case">${libelle}</text>`;
  }).join('');
  return `<path d="${chemin}" fill="none" stroke="${CONTOUR}" stroke-width="14" stroke-dasharray="4 30" stroke-linecap="round"/>${cases}`;
}

// Les animaux d'une même case se serrent sur elle, sans se cacher.
function placePion(positions, numero, index, total) {
  const { x, y } = positions[Math.min(numero, positions.length - 1)];
  const colonnes = Math.min(total, 5);
  const colonne = index % 5;
  const ligne = Math.floor(index / 5);
  return `translate(${x - 40 + (colonne - (colonnes - 1) / 2) * 38}px, ${y - 100 - ligne * 56}px)`;
}

let carteDessinee = '';

function afficherCarte(salle) {
  const { objectif } = salle.format;
  const positions = positionsCases(objectif);
  const caseDe = (joueur, points) => Math.min(points ?? joueur.pointsGlobaux, objectif);
  const placer = (joueur, champ) => {
    const numero = caseDe(joueur, champ(joueur));
    const memeCase = salle.joueurs.filter((autre) => caseDe(autre, champ(autre)) === numero);
    return placePion(positions, numero, memeCase.indexOf(joueur), memeCase.length);
  };
  const cle = `${salle.code}:${salle.numeroPartie}`;
  const pions = document.getElementById('carte-pions');
  document.getElementById('carte-cases').innerHTML = dessinerCases(positions);
  const redessiner = carteDessinee !== cle;
  carteDessinee = cle;
  pions.replaceChildren(...salle.joueurs.map((joueur) => {
    const pion = document.createElement('div');
    pion.className = 'pion';
    pion.classList.toggle('deconnecte', !joueur.connecte);
    pion.innerHTML = animalSvg(joueur.couleur, joueur.pointsGlobaux > (joueur.casesAvant ?? 0) ? 'ravi' : 'neutre');
    pion.style.transform = placer(joueur, redessiner ? (j) => j.casesAvant ?? j.pointsGlobaux : (j) => j.pointsGlobaux);
    pion.dataset.arrivee = placer(joueur, (j) => j.pointsGlobaux);
    return pion;
  }));
  if (!redessiner) return;
  setTimeout(() => {
    for (const pion of pions.children) pion.style.transform = pion.dataset.arrivee;
  }, 900);
}

// Sous la carte : un mot sur le premier, et une fois sur deux sur le dernier.
function commenterCarte(salle) {
  const parId = (id) => salle.joueurs.find((joueur) => joueur.id === id);
  const cle = `${salle.code}:${salle.numeroPartie}`;
  const ordre = salle.tableau;
  const enQueue = salle.numeroPartie % 2 === 0 && ordre.length > 1;
  faireParler('barnabe-tableau', salle, enQueue ? 'dernier' : 'carte', cle, valeursDe(enQueue ? ordre.at(-1) : ordre[0]));
}

function completerTableau(salle) {
  const aventure = salle.format.type === 'aventure';
  document.querySelector('main[data-ecran="tableau"]').classList.toggle('avec-carte', aventure);
  document.getElementById('carte').hidden = !aventure;
  document.getElementById('carte-joueurs').hidden = !aventure;
  document.getElementById('tableau-global').hidden = aventure;
  if (aventure) {
    afficherCarte(salle);
    document.getElementById('carte-joueurs').replaceChildren(...salle.tableau.map((ligne) => {
      const element = document.createElement('li');
      element.append(pastille(ligne.couleur), texte('pseudo', ligne.pseudo), texte('score', ligne.pointsGlobaux));
      griserSiDeconnecte(element, ligne);
      return element;
    }));
  }
  commenterCarte(salle);
  const muet = salle.animateur !== 'bavard';
  document.querySelector('main[data-ecran="tableau"] .attente').hidden = !muet;
  document.querySelector('main[data-ecran="tableau"] .prochain-mode').hidden = aventure && !muet;
}

// ---------- Cérémonie ----------

let ceremonieDessinee = '';

function afficherCeremonie(salle) {
  const gagnant = salle.tableau.find((ligne) => ligne.id === salle.grandGagnantId);
  const premiers = salle.tableau.filter((ligne) => ligne.rang === 1);
  document.getElementById('grand-gagnant').textContent = premiers.length > 1
    ? `Ex æquo : ${premiers.map((ligne) => ligne.pseudo).join(', ')}`
    : gagnant.pseudo;
  document.getElementById('ceremonie-champion').innerHTML = animalSvg(gagnant.couleur, 'ravi');
  faireParler('barnabe-ceremonie', salle, 'ceremonie', `${salle.code}:${salle.numeroPartie}`);
  document.querySelector('main[data-ecran="grandGagnant"] .attente').hidden = salle.animateur === 'bavard';
  const cle = `${salle.code}:${salle.numeroPartie}:${salle.tableau.length}`;
  if (ceremonieDessinee === cle) return;
  ceremonieDessinee = cle;
  // Les titres arrivent un par un, du dernier au premier.
  document.getElementById('titres').replaceChildren(...salle.tableau.map((ligne, index) => {
    const element = document.createElement('li');
    element.style.animationDelay = `${1 + (salle.tableau.length - 1 - index) * 0.6}s`;
    const { titre, raison } = salle.titres[ligne.id];
    const tete = document.createElement('div');
    tete.innerHTML = animalSvg(ligne.couleur, ligne.rang === 1 ? 'ravi' : 'neutre');
    const bloc = document.createElement('div');
    bloc.append(texte('titre-decerne', titre), texte('nom-titre', `${ligne.pseudo} · ${ligne.pointsGlobaux} pt${ligne.pointsGlobaux > 1 ? 's' : ''}`), texte('raison', raison));
    element.append(tete, bloc);
    return element;
  }));
}
