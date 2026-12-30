// Compteurs de contenu d'admin.html : ce que chaque jeu a en réserve, compté dans les vrais
// fichiers de data/ que l'on choisit. Script classique (sans import) : la page s'ouvre par
// double-clic. Fonctions pures, testées par admin-compteurs.test.js.

const TROIS_NIVEAUX = { 1: 'Facile', 2: 'Moyen', 3: 'Difficile' };
const DEUX_NIVEAUX = { 1: 'Facile', 2: 'Difficile' };
const THEMES = {
  geographie: 'Géographie', histoire: 'Histoire', sciences: 'Sciences', nature: 'Nature', 'art-litterature': 'Art et littérature',
  'cinema-tv': 'Cinéma et TV', musique: 'Musique', sport: 'Sport', gastronomie: 'Gastronomie', 'langue-divers': 'Langue et divers',
  'maths-logique': 'Maths et logique', images: 'En images',
};
const GENRES_IMAGES = { drapeau: 'Drapeaux', silhouette: 'Silhouettes de pays', monument: 'Monuments', tableau: 'Tableaux' };

const parNiveau = (noms, champ = 'niveau') => ({ titre: 'Par niveau', cle: (e) => noms[e[champ]] ?? `Niveau ${e[champ]}`, ordre: Object.values(noms) });
const parTheme = { titre: 'Par thème', cle: (e) => THEMES[e.categorie] ?? e.categorie, ordre: Object.values(THEMES) };

// Les catégories d'une chanson viennent des playlists où elle se trouve : elle peut en avoir plusieurs.
function categoriesDeChanson(chanson, playlists) {
  const noms = new Set((chanson.playlists ?? []).map((id) => playlists?.[id]?.categorie).filter(Boolean));
  return noms.size ? [...noms] : ['Sans catégorie'];
}

// Un compteur par jeu. fichiers : les fichiers lus, dans data/. elements(...contenus) : ce qui peut
// vraiment sortir en jeu (les éléments écartés à la main ne comptent pas). details : les
// répartitions, cle(element, ...contenus) donnant le groupe, ou plusieurs. sansContenu : le jeu
// n'a pas de fichier de contenu, on dit pourquoi.
const COMPTEURS = {
  quiz: {
    fichiers: ['questions.json', 'questions-images.json'], unite: 'questions', elements: (textes, images) => [...textes, ...images],
    details: [parTheme, parNiveau(TROIS_NIVEAUX, 'difficulte'),
      { titre: 'Images', cle: (e) => (e.image ? GENRES_IMAGES[e.image.genre] ?? e.image.genre : null) }],
  },
  estimation: { fichiers: ['estimation.json'], unite: 'questions', details: [parTheme, parNiveau(TROIS_NIVEAUX, 'difficulte')] },
  'qui-de-nous': { fichiers: ['qui-de-nous.json'], unite: 'questions' },
  undercover: { fichiers: ['undercover.json'], unite: 'paires de mots' },
  'meme-reponse': { fichiers: ['meme-reponse.json'], unite: 'questions' },
  bluff: { fichiers: ['bluff.json'], unite: 'questions' },
  legende: { fichiers: ['legende.json'], unite: 'GIF', elements: (gifs) => gifs.filter((gif) => gif.garder) },
  'blind-test': {
    fichiers: ['blind-test.json', 'playlists-blind-test.json'], unite: 'chansons',
    elements: (chansons) => chansons.filter((chanson) => chanson.garder),
    details: [{ titre: 'Par catégorie (une chanson peut en avoir plusieurs)', cle: (e, _, playlists) => categoriesDeChanson(e, playlists) }],
  },
  geoquiz: {
    fichiers: ['geoquiz.json', 'geoquiz-exclus.json', 'geoquiz-photos.json'], unite: 'lieux',
    elements: (lieux, exclus) => lieux.filter((lieu) => !exclus.includes(lieu.id)),
    details: [
      parNiveau(TROIS_NIVEAUX, 'difficulte'),
      { titre: 'Photos par lieu', cle: (lieu) => `${lieu.photos.length} photo${lieu.photos.length > 1 ? 's' : ''}` },
    ],
  },
  'mot-le-plus-long': { fichiers: ['mots.txt'], unite: 'mots au dictionnaire', details: [{ titre: 'Par longueur', cle: (mot) => `${mot.length} lettres` }] },
  'le-compte-est-bon': { sansContenu: 'Les nombres sont tirés par le serveur à chaque manche.' },
  'petit-bac': { sansContenu: 'Les lettres sont tirées par le serveur, les catégories sont dans le code du jeu.' },
  nuancier: { fichiers: ['nuancier.json'], unite: 'logos' },
  'defi-encheres': { fichiers: ['defi-encheres.json'], unite: 'défis' },
  'qui-suis-je': { fichiers: ['qui-suis-je.json'], unite: 'personnages', details: [parNiveau(DEUX_NIVEAUX), { titre: 'Par catégorie', cle: (e) => e.categorie, maximum: 12 }] },
  'wiki-course': { fichiers: ['wiki-course.json'], unite: 'courses', details: [parNiveau(DEUX_NIVEAUX)] },
  chapeau: { fichiers: ['chapeau.json'], unite: 'mots à piocher' },
  'cherche-trouve': {
    fichiers: ['cherche-trouve.json'], unite: 'scènes',
    details: [{ titre: 'Détails à trouver', cle: (scene) => Array(scene.details.length).fill(scene.nom) }],
  },
  dessin: { fichiers: ['dessin.json'], unite: 'mots à dessiner', details: [parNiveau(TROIS_NIVEAUX)] },
  'telephone-dessine': { fichiers: ['telephone-dessine.json'], unite: 'phrases de départ' },
  menteur: { sansContenu: 'Il n\'y a que des dés.' },
  'vrai-faux': { fichiers: ['vrai-faux.json'], unite: 'affirmations', details: [{ titre: 'Réponse', cle: (e) => (e.vrai ? 'Vraies' : 'Fausses') }] },
  sondage: { fichiers: ['sondage.json'], unite: 'questions' },
  'dans-l-ordre': { fichiers: ['dans-l-ordre.json'], unite: 'séries à ranger' },
  'deux-verites': { sansContenu: 'Les joueurs écrivent tout eux-mêmes.' },
  'mot-interdit': { fichiers: ['mot-interdit.json'], unite: 'cartes' },
  'village-endormi': { fichiers: ['village-endormi.json'], unite: 'cartes de rôle', elements: ({ roles }) => roles, details: [{ titre: 'Par camp', cle: ({ camp }) => camp }] },
  rebus: { fichiers: ['rebus.json'], unite: 'rébus', details: [{ titre: 'Par catégorie', cle: (e) => e.categorie }] },
  'plus-ou-moins': {
    fichiers: ['plus-ou-moins.json'], unite: 'valeurs à comparer',
    elements: (series) => series.flatMap(({ id, titre, elements }) => elements.map(() => `${titre} (${id.slice(3)})`)),
    details: [{ titre: 'Par série', cle: (serie) => serie, maximum: 20 }],
  },
  'suite-infernale': { sansContenu: 'Le serveur invente les suites de couleurs.' },
  rafale: { sansContenu: 'Les défis sont fabriqués par le serveur.' },
  // Pas un jeu : ce que dit Barnabé.
  barnabe: {
    fichiers: ['animateur.json'], unite: 'répliques',
    elements: ({ moments }) => Object.entries(moments).flatMap(([moment, phrases]) => phrases.map(() => moment)),
    details: [{ titre: 'Par moment', cle: (moment) => moment }],
  },
};

// Le contenu d'un fichier choisi : une ligne par élément pour un .txt, sinon du JSON.
function lireContenu(nom, texte) {
  if (nom.endsWith('.txt')) return texte.split('\n').map((ligne) => ligne.trim()).filter(Boolean);
  return JSON.parse(texte);
}

// [{ nom, nombre }], du plus fourni au moins fourni, ou dans l'ordre donné.
function repartir({ cle, ordre, maximum }, elements, contenus) {
  const nombres = new Map();
  for (const element of elements) {
    for (const groupe of [cle(element, ...contenus)].flat()) {
      if (groupe !== null) nombres.set(groupe, (nombres.get(groupe) ?? 0) + 1);
    }
  }
  const lignes = [...nombres].map(([nom, nombre]) => ({ nom, nombre }));
  if (ordre) lignes.sort((a, b) => ordre.indexOf(a.nom) - ordre.indexOf(b.nom));
  else lignes.sort((a, b) => b.nombre - a.nombre || a.nom.localeCompare(b.nom, 'fr', { numeric: true }));
  if (!maximum || lignes.length <= maximum) return lignes;
  const autres = lignes.slice(maximum);
  return [...lignes.slice(0, maximum), { nom: `${autres.length} autres`, nombre: autres.reduce((total, ligne) => total + ligne.nombre, 0) }];
}

// contenus : { 'questions.json': contenu, … }. Renvoie { nombre, unite, details },
// { sansContenu }, ou { manquants: [fichiers absents ou illisibles] }.
function compterJeu(id, contenus) {
  const { fichiers, unite, elements = (contenu) => contenu, details = [], sansContenu } = COMPTEURS[id];
  if (sansContenu) return { sansContenu };
  const manquants = fichiers.filter((nom) => contenus[nom] === undefined);
  if (manquants.length) return { manquants };
  const lus = fichiers.map((nom) => contenus[nom]);
  const comptes = elements(...lus);
  return {
    nombre: comptes.length,
    unite,
    details: details.map((detail) => ({ titre: detail.titre, lignes: repartir(detail, comptes, lus) })),
  };
}
