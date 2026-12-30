// La grande expédition sur la TV (docs/aventure.md) : la salle d'attente, la roue,
// l'explication, le plateau et la cérémonie. Affichage seulement : tout vient de salle:etat. Barnabé est dans barnabe.js.

// ---------- Salle d'attente ----------

let dernierArrivant = null;
let idsConnus = [];

// Barnabé accueille les arrivants, sur l'écran du QR code puis sur le plateau (« tableau »).
function animerLobby(salle, ecran) {
  const nouveaux = salle.joueurs.filter((joueur) => !idsConnus.includes(joueur.id));
  if (nouveaux.length) dernierArrivant = nouveaux.at(-1).id;
  idsConnus = salle.joueurs.map((joueur) => joueur.id);
  const absent = salle.joueurs.find((joueur) => !joueur.connecte);
  const arrivant = salle.joueurs.find((joueur) => joueur.id === dernierArrivant);
  const main = document.querySelector(`main[data-ecran="${ecran}"]`);
  const barnabe = `barnabe-${ecran}`;
  if (ecran === 'lobby') main.classList.toggle('charge', salle.joueurs.length > 4);
  if (absent) faireParler(barnabe, salle, 'deconnexion', absent.id, valeursDe(absent));
  else if (arrivant) faireParler(barnabe, salle, 'arrivee', arrivant.id, valeursDe(arrivant));
  else faireParler(barnabe, salle, 'salleVide', 'vide');
  main.querySelector('.attente').hidden = salle.animateur === 'bavard';
}

socket.on('tv:coucou', (joueurId) => {
  const etiquette = document.querySelector(`main:not([hidden]) :is(#liste-joueurs li, #pupitres li)[data-id="${joueurId}"]`);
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
  faireParler('barnabe-explication', salle, 'explication', annonce.numero);
  document.getElementById('explication-titre').textContent = annonce.jeu.nom;
  const cartes = repliques?.regles[annonce.jeu.id] ?? [salle.modeChoisi.regleCourte];
  document.getElementById('explication-cartes').replaceChildren(...cartes.map((regle) => {
    const carte = document.createElement('li');
    carte.textContent = regle;
    return carte;
  }));
  document.querySelector('main[data-ecran="explication"]').classList.toggle('charge', salle.joueurs.length > 5);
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
  const options = document.getElementById('explication-options');
  options.hidden = !salle.reglages;
  if (salle.reglages) options.textContent = `${salle.reglages.titre} : ${salle.reglages.resume}`;
  const chrono = document.getElementById('explication-chrono');
  // L'hôte a les options ouvertes : rien ne presse.
  if (annonce.tempsRestantMs === null) {
    chrono.textContent = '⏸';
    chrono.classList.remove('urgent');
  } else lancerChrono(chrono, annonce.tempsRestantMs);
}

function afficherAnnonce(salle) {
  const etape = salle.annonceVue.etape;
  afficherEcran(etape === 'roue' ? 'roue' : 'explication');
  if (etape === 'roue') afficherRoue(salle);
  else afficherExplication(salle);
}

// ---------- Le plateau ----------

let plateauDessine = '';
let etapeDuPlateau = '';

// Un candidat derrière son pupitre : son animal, son nom, ses points et ce qu'il vient de gagner.
function pupitre(salle, ligne) {
  // En salle d'attente, rien n'est encore gagné : ni gain, ni déçu.
  const enAttente = salle.etat === 'lobby';
  const gain = enAttente ? 0 : salle.gainsPartie?.[ligne.id] ?? 0;
  const element = document.createElement('li');
  element.dataset.id = ligne.id;
  element.style.setProperty('--couleur', `var(--joueur-${ligne.couleur})`);
  element.classList.toggle('en-tete', ligne.rang === 1 && ligne.pointsGlobaux > 0);
  const candidat = document.createElement('div');
  candidat.className = 'candidat';
  candidat.innerHTML = animalSvg(ligne.couleur, gain > 0 || enAttente ? 'ravi' : 'depite');
  const face = document.createElement('div');
  face.className = 'face';
  const score = texte('score', ligne.pointsGlobaux);
  score.dataset.depart = ligne.pointsGlobaux - gain;
  score.dataset.arrivee = ligne.pointsGlobaux;
  face.append(texte('pseudo', ligne.pseudo), score);
  if (!enAttente) face.append(texte('gain', `+${gain}`));
  element.append(candidat, face);
  griserSiDeconnecte(element, ligne);
  return element;
}

// Les pupitres ne sont reconstruits que si quelque chose change : le compteur n'est pas relancé
// par une simple rediffusion. Sur un plateau déjà affiché, seuls les nouveaux arrivent en rebond.
function afficherPlateau(salle) {
  const etape = `${salle.code}:${salle.etat}:${salle.numeroPartie}`;
  const cle = JSON.stringify([etape, salle.tenues, salle.tableau.map((l) => [l.id, l.pointsGlobaux, l.connecte, l.couleur])]);
  if (cle === plateauDessine) return;
  plateauDessine = cle;
  const liste = document.getElementById('pupitres');
  liste.classList.toggle('serre', salle.tableau.length > 5);
  const dejaLa = etape === etapeDuPlateau ? [...liste.children].map((element) => element.dataset.id) : null;
  etapeDuPlateau = etape;
  liste.replaceChildren(...salle.tableau.map((ligne) => pupitre(salle, ligne)));
  if (!dejaLa) return;
  for (const element of liste.children) element.classList.toggle('deja-la', dejaLa.includes(element.dataset.id));
  if (salle.etat === 'lobby' && liste.querySelector('li:not(.deja-la)')) sonner('arrivee');
}

// Barnabé, en présentateur : un mot sur le premier, et une fois sur deux sur le dernier.
function commenterPlateau(salle) {
  const cle = `${salle.code}:${salle.numeroPartie}`;
  const ordre = salle.tableau;
  // Un accessoire gagné passe avant tout le reste, une fois sur deux.
  const habilles = salle.joueurs.filter((joueur) => joueur.nouvelAccessoire && joueur.nouvelAccessoire !== 'noeud');
  if (habilles.length && salle.numeroPartie % 3 !== 0) {
    const joueur = habilles[salle.numeroPartie % habilles.length];
    faireParler('barnabe-tableau', salle, 'accessoire', cle, { ...valeursDe(joueur), accessoire: nomAccessoire(joueur.nouvelAccessoire).toLocaleLowerCase('fr') });
    return;
  }
  // Pas de « dernier » quand tout le monde est à égalité.
  const enQueue = salle.numeroPartie % 2 === 0 && ordre.at(-1).rang > 1;
  faireParler('barnabe-tableau', salle, enQueue ? 'dernier' : 'plateau', cle, valeursDe(enQueue ? ordre.at(-1) : ordre[0]));
}

function completerTableau(salle) {
  afficherPlateau(salle);
  commenterPlateau(salle);
  const muet = salle.animateur !== 'bavard';
  const attente = document.getElementById('attente-plateau');
  attente.textContent = 'L\'hôte peut relancer. Il le fera, je le connais.';
  attente.hidden = !muet;
  document.querySelector('main[data-ecran="tableau"] .prochain-mode').hidden = !muet;
}

// ---------- Cérémonie ----------

let ceremonieDessinee = '';

// Roulement de tambour, puis le vainqueur, ses confettis et sa fanfare. Déjà là au rechargement.
function montrerChampion(gagnant, delaiS) {
  const attente = premierEtatRecu ? 0 : delaiS;
  const champion = document.getElementById('ceremonie-champion');
  champion.innerHTML = animalSvg(gagnant.couleur, 'ravi');
  for (const id of ['ceremonie-champion', 'grand-gagnant']) {
    const element = document.getElementById(id);
    element.classList.remove('entree');
    void element.offsetWidth;
    element.style.animationDelay = `${attente}s`;
    element.classList.add('entree');
  }
  if (premierEtatRecu) return;
  jouerSon('roulement', { dans: Math.max(0, attente - 1.6), duree: 1.6 });
  jouerSon('podium', { dans: attente });
  lancerConfettis(attente);
}

function afficherCeremonie(salle) {
  const gagnant = salle.tableau.find((ligne) => ligne.id === salle.grandGagnantId);
  const premiers = salle.tableau.filter((ligne) => ligne.rang === 1);
  document.getElementById('grand-gagnant').textContent = premiers.length > 1
    ? `Ex æquo : ${premiers.map((ligne) => ligne.pseudo).join(', ')}`
    : gagnant.pseudo;
  faireParler('barnabe-ceremonie', salle, 'ceremonie', `${salle.code}:${salle.numeroPartie}`);
  document.querySelector('main[data-ecran="grandGagnant"] .attente').hidden = salle.animateur === 'bavard';
  const cle = `${salle.code}:${salle.numeroPartie}:${salle.tableau.length}`;
  if (ceremonieDessinee === cle) return;
  ceremonieDessinee = cle;
  // Les titres arrivent un par un, du dernier au premier. Le nom du vainqueur attend la fin.
  const intervalle = Math.min(1.2, 7 / salle.tableau.length);
  const finDesTitres = 1 + salle.tableau.length * intervalle;
  montrerChampion(gagnant, finDesTitres);
  const liste = document.getElementById('titres');
  // À peu de joueurs, une seule colonne de grandes cartes : l'écran reste plein.
  liste.classList.toggle('grands', salle.tableau.length <= 5);
  liste.replaceChildren(...salle.tableau.map((ligne, index) => {
    const element = document.createElement('li');
    element.style.animationDelay = `${1 + (salle.tableau.length - 1 - index) * intervalle}s`;
    const { titre, raison } = salle.titres[ligne.id];
    const tete = document.createElement('div');
    tete.innerHTML = animalSvg(ligne.couleur, ligne.rang === 1 ? 'ravi' : 'neutre');
    const bloc = document.createElement('div');
    bloc.append(texte('titre-decerne', titre), texte('nom-titre', `${ligne.pseudo} · ${ligne.pointsGlobaux} pt${ligne.pointsGlobaux > 1 ? 's' : ''}`), texte('raison', raison));
    element.append(tete, bloc);
    return element;
  }));
}
