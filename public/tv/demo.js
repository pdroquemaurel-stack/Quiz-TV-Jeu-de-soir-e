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
    titres: Object.fromEntries(joueurs.map((j) => [j.id, { titre: 'Toujours à deux doigts', raison: 'Démonstration' }])),
  };
  const annonce = { jeu: jeux[1], quartiers: jeux, prets: ['j0', 'j2'], parRoue: true, tempsRestantMs: 20000 };
  const scenes = [
    ['Arrivée', { etat: 'lobby' }],
    ['Roue', { etat: 'annonce', annonceVue: { ...annonce, etape: 'roue', numero: 1 } }],
    ['Explication', { etat: 'annonce', annonceVue: { ...annonce, etape: 'explication', numero: 1 } }],
    ['Plateau', { etat: 'tableau' }],
    ['Cérémonie', { etat: 'grandGagnant' }],
  ];

  const titresDemo = ['Main en or', 'La fusée', 'Le gros coup', 'Toujours à deux doigts', 'La marche du bas', 'Âme de sportif', 'Force tranquille', 'Mascotte officielle', 'Touriste de luxe', 'Public en or'];
  joueurs.forEach((j, i) => { base.titres[j.id].titre = titresDemo[i]; });
  document.getElementById('scene').classList.add('demo');
  const barre = document.createElement('div');
  barre.className = 'planche-sons';
  let courante = 0;
  const montrer = (index) => {
    courante = (index + scenes.length) % scenes.length;
    carteDessinee = '';
    ceremonieDessinee = '';
    annonceDessinee = '';
    afficherEtat({ ...base, ...scenes[courante][1] });
  };
  for (const [index, [nom]] of scenes.entries()) barre.append(boutonPlanche(nom, () => montrer(index)));
  barre.style.zIndex = 20;
  document.getElementById('scene').append(barre);
  document.addEventListener('keydown', (evenement) => {
    if (evenement.key === 'ArrowRight') montrer(courante + 1);
    if (evenement.key === 'ArrowLeft') montrer(courante - 1);
  });
  // Les répliques arrivent du serveur : la première scène les attend un instant.
  setTimeout(() => montrer(0), 500);
}

if (new URLSearchParams(location.search).has('demo')) lancerDemo();
