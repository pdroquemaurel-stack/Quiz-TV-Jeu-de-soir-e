// Répétition générale (/tv?demo) : les écrans de l'expédition avec de faux joueurs, sans salle
// ni téléphone. Flèches ← → ou clic sur les boutons.

function lancerDemo() {
  socket.off('salle:etat');
  socket.off('connect');
  socket.disconnect();
  document.getElementById('bandeau-connexion').hidden = true;

  const pseudos = ['Léa', 'Sam', 'Noa', 'Paul', 'Inès', 'Hugo', 'Zoé', 'Malik', 'Jade', 'Tom'];
  const points = [42, 35, 35, 28, 22, 20, 15, 11, 8, 0];
  const gains = [15, 10, 10, 12, 4, 5, 2, 3, 1, 0];
  const joueurs = pseudos.map((pseudo, i) => ({
    id: `j${i}`, pseudo, couleur: i + 1, connecte: true, score: 0,
    pointsGlobaux: points[i], medailles: { or: 0, argent: 0, bronze: 0 },
  }));
  const tableau = joueurs.map((j) => ({ ...j, rang: 1 + points.filter((p) => p > j.pointsGlobaux).length }));
  const jeux = ['Quiz', 'Le bluff', 'GéoQuiz', 'Blind test', 'Petit bac', 'Nuancier'].map((nom, i) => ({ id: ['quiz', 'bluff', 'geoquiz', 'blind-test', 'petit-bac', 'nuancier'][i], nom }));
  const base = {
    code: 'DEMO', mode: 'bluff', hoteId: 'j0', joueurs, tableau, animateur: 'bavard', numeroPartie: 1,
    format: { type: 'aventure', jeux: 5, duree: 'moyenne' }, formatValide: true,
    modeChoisi: { nom: 'Le bluff', regleCourte: 'Mentez bien.', joueursMin: 4, assezDeJoueurs: true },
    etatMode: {}, reglages: null,
    gainsPartie: Object.fromEntries(joueurs.map((j, i) => [j.id, gains[i]])), medaillesPartie: {}, departage: false, pause: null,
    urlJoueur: `${location.origin}/joueur?code=DEMO`, grandGagnantId: 'j0',
    ambiance: { voix: false, musique: 0, sons: 0 },
    tenues: { 1: 'couronne', 2: 'noeud', 3: 'bonnet', 4: 'casquette', 5: 'fleur', 6: 'moustache', 7: 'lunettes', 8: 'bandeau', 9: 'chapeau' },
    titres: Object.fromEntries(joueurs.map((j) => [j.id, { titre: 'Toujours à deux doigts', raison: 'Démonstration' }])),
  };
  const annonce = { jeu: jeux[1], quartiers: jeux, prets: ['j0', 'j2'], parRoue: true, tempsRestantMs: 20000 };
  const scenes = [
    ['Arrivée', { etat: 'lobby', formatValide: false }],
    ['Pupitres', { etat: 'lobby' }],
    ['Roue', { etat: 'annonce', annonceVue: { ...annonce, etape: 'roue', numero: 1 } }],
    ['Explication', { etat: 'annonce', annonceVue: { ...annonce, etape: 'explication', numero: 1 } }],
    ['Plateau', { etat: 'tableau' }],
    ['Podium', { etat: 'podium', etatMode: { classement: tableau.map((j) => ({ ...j, score: j.pointsGlobaux * 100 })) } }],
    ['Cérémonie', { etat: 'grandGagnant' }],
    ['Barnabé', { etat: 'tableau' }],
    ['À 4', { etat: 'grandGagnant', joueurs: joueurs.slice(0, 4), tableau: tableau.slice(0, 4) }],
  ];

  const titresDemo = ['Main en or', 'La fusée', 'Le gros coup', 'Toujours à deux doigts', 'La marche du bas', 'Âme de sportif', 'Force tranquille', 'Mascotte officielle', 'Touriste de luxe', 'Public en or'];
  joueurs.forEach((j, i) => { base.titres[j.id].titre = titresDemo[i]; });
  document.getElementById('scene').classList.add('demo');
  const barre = document.createElement('div');
  barre.className = 'planche-sons';
  let courante = 0;
  // Pas de salle, donc pas de QR code : le logo à sa place.
  for (const image of document.querySelectorAll('.qr')) image.addEventListener('error', () => { image.src = '/commun/logo.svg'; });
  const montrer = (index) => {
    document.querySelector('.planche-barnabe')?.remove();
    courante = (index + scenes.length) % scenes.length;
    plateauDessine = '';
    ceremonieDessinee = '';
    annonceDessinee = '';
    afficherEtat({ ...base, ...scenes[courante][1] });
    if (scenes[courante][0] === 'Barnabé') afficherPlancheBarnabe();
  };
  // Pour la visite guidée des nouveautés (public/nouveautes/).
  window.montrerScene = (nom) => montrer(scenes.findIndex(([autre]) => autre === nom));
  for (const [index, [nom]] of scenes.entries()) barre.append(boutonPlanche(nom, () => montrer(index)));
  ajouterEcransDesJeux(barre, base);
  barre.style.zIndex = 20;
  document.getElementById('scene').append(barre);
  document.addEventListener('keydown', (evenement) => {
    if (evenement.target.tagName === 'SELECT') return;
    if (evenement.key === 'ArrowRight') montrer(courante + 1);
    if (evenement.key === 'ArrowLeft') montrer(courante - 1);
  });
  // Les répliques arrivent du serveur : la première scène les attend un instant.
  setTimeout(() => montrer(0), 500);
}

// Barnabé en grand : toutes ses expressions, et chaque geste à la demande. Un clic sur l'un
// d'eux le fait parler.
const EXPRESSIONS_PLANCHE = [
  ['neutre', 'saluer', 'Accueil'], ['ravi', 'sauter', 'Victoire'], ['fier', 'applaudir', 'Remontée'], ['surpris', 'sursaut', 'Nouveau premier'],
  ['sournois', 'ricaner', 'Le dernier'], ['blase', 'soupirer', 'Tout le monde a faux'], ['triste', 'chercher', 'Déconnexion'], ['endormi', '', 'Salle vide'],
];
const LIBELLES_GESTES = {
  saluer: 'Saluer', applaudir: 'Applaudir', sauter: 'Sauter', sursaut: 'Sursauter', hausser: 'Hausser les ailes', montrer: 'Montrer', chercher: 'Chercher', soupirer: 'Soupirer', ricaner: 'Ricaner',
};

function afficherPlancheBarnabe() {
  const planche = creer('div', 'planche-barnabe');
  planche.append(creer('h1', '', 'Barnabé, sous toutes ses plumes'));
  for (const [humeur, geste, legende] of EXPRESSIONS_PLANCHE) {
    const figure = creer('figure');
    figure.innerHTML = hibouSvg(humeur, geste);
    figure.append(creer('figcaption', '', legende));
    figure.addEventListener('click', () => {
      if (geste) faireGeste(figure.firstElementChild, geste);
      faireBougerLeBec(figure.firstElementChild, 2500);
    });
    planche.append(figure);
  }
  const gestes = creer('div', 'gestes');
  for (const [geste, libelle] of Object.entries(LIBELLES_GESTES)) {
    const bouton = creer('button', '', libelle);
    bouton.addEventListener('click', () => planche.querySelectorAll('.hibou').forEach((hibou) => faireGeste(hibou, geste)));
    gestes.append(bouton);
  }
  planche.append(gestes);
  document.getElementById('scene').append(planche);
}

// Tous les écrans des jeux, à 10 joueurs, tels que les robots les ont joués
// (scripts/construire-demo.js). Le contenu est figé : les chronos tournent à vide.
let ecransDesJeux = {};

function ajouterEcransDesJeux(barre, base) {
  const choix = document.createElement('select');
  choix.append(new Option('Écrans des jeux…', ''));
  choix.addEventListener('change', () => { if (choix.value) montrerEcranDeJeu(choix.value); });
  barre.append(choix);
  fetch('/commun/demo-etats.json').then((reponse) => reponse.json()).then(({ tv }) => {
    ecransDesJeux = Object.fromEntries(Object.entries(tv).map(([cle, vue]) => [cle, {
      ...vue, code: 'DEMO', urlJoueur: base.urlJoueur, animateur: 'bavard',
    }]));
    const groupes = new Map();
    for (const [cle, vue] of Object.entries(ecransDesJeux)) {
      if (!groupes.has(vue.mode)) {
        const groupe = document.createElement('optgroup');
        groupe.label = vue.mode;
        groupes.set(vue.mode, groupe);
        choix.append(groupe);
      }
      groupes.get(vue.mode).append(new Option(cle.slice(vue.mode.length + 1), cle));
    }
  });
}

function montrerEcranDeJeu(cle) {
  document.querySelector('.planche-barnabe')?.remove();
  etapeAffichee = '';
  afficherEtat(structuredClone(ecransDesJeux[cle]));
}

// Dans la console : await controlerDebordements(). Passe tous les écrans en revue et liste les
// textes qui sortent de la TV ou qui sont coupés.
async function controlerDebordements(filtre = '') {
  const fige = document.createElement('style');
  fige.textContent = '*{animation:none!important;transition:none!important}';
  document.head.append(fige);
  const problemes = [];
  for (const cle of Object.keys(ecransDesJeux).filter((nom) => nom.startsWith(filtre))) {
    try {
      montrerEcranDeJeu(cle);
    } catch (erreur) {
      problemes.push(`${cle} : ERREUR ${erreur.message}`);
      continue;
    }
    await new Promise((resolve) => setTimeout(resolve, 60));
    problemes.push(...debordementsDe(cle, document.querySelector('main:not([hidden])'), document.getElementById('scene').getBoundingClientRect()));
  }
  fige.remove();
  return problemes;
}

function debordementsDe(cle, ecran, cadre) {
  if (!ecran) return [`${cle} : aucun écran`];
  const echelle = cadre.width / 1920;
  const trouves = [];
  for (const element of ecran.querySelectorAll('*')) {
    const texteDirect = [...element.childNodes].some((noeud) => noeud.nodeType === 3 && noeud.textContent.trim());
    if (!texteDirect || element.closest('svg, .leaflet-container')) continue;
    const boite = element.getBoundingClientRect();
    if (boite.width === 0) continue;
    const [gauche, haut, droite, bas] = [boite.left - cadre.left, boite.top - cadre.top, boite.right - cadre.left, boite.bottom - cadre.top]
      .map((valeur) => Math.round(valeur / echelle));
    const nom = `${element.id || element.className || element.tagName} « ${element.textContent.trim().slice(0, 30)} »`;
    if (gauche < -2 || haut < -2 || droite > 1922 || bas > 1082) trouves.push(`${cle} : ${nom} sort de l'écran (${gauche},${haut} → ${droite},${bas})`);
    else if (element.scrollWidth > element.clientWidth + 4 && getComputedStyle(element).overflowX === 'hidden' && !/pseudo/.test(element.className)) trouves.push(`${cle} : ${nom} est coupé`);
  }
  return trouves.slice(0, 4);
}

if (new URLSearchParams(location.search).has('demo')) lancerDemo();
