// Visite guidée des nouveautés (/nouveautes) : flèches ← →. Les écrans sont ceux des
// répétitions générales de la TV et du téléphone, dans deux cadres.

// tv et tel : clés de commun/demo-etats.json. scene : bouton de la répétition de l'expédition.
const pages = [
  { chapitre: 'La soirée', titre: 'Un plateau plus vivant', scene: 'Plateau', legende: 'Les animaux portent les accessoires gagnés à la fin de chaque partie : couronne, moustache, bonnet… (Dans la visite, la TV et le téléphone ne montrent pas toujours la même manche.)' },
  { chapitre: 'La soirée', titre: 'Barnabé commente en direct', tv: 'quiz-revelation', tel: 'quiz-resultat', legende: 'Il remarque les remontées, les séries, les ratés. Sa voix se règle sur le téléphone de l’hôte.', actions: [
    ['Nouveau leader', () => commenter('nouveauLeader')], ['Remontée', () => commenter('remontee')], ['Raté', () => commenter('serieRatee')], ['Dernière manche', montrerDerniereManche]], arrivee: () => commenter('nouveauLeader') },
  { chapitre: 'La soirée', titre: 'Réactions et confettis', scene: 'Podium', legende: 'Depuis son téléphone, chacun envoie un émoji : son animal s’envole avec, sur la TV.', actions: [
    ['👏', () => reagir(0)], ['😂', () => reagir(1)], ['😱', () => reagir(2)], ['🔥', () => reagir(4)], ['Confettis', () => cadreTv.lancerConfettis()]], arrivee: () => [0, 1, 2, 4].forEach((numero, i) => setTimeout(() => reagir(numero), i * 350)) },
  { chapitre: 'La soirée', titre: 'Une musique par famille de jeux', scene: 'Roue', legende: 'Clique sur une ambiance pour l’écouter. Dans les autres pages, la touche S met le son du jeu.', actions: [
    ['Attente', () => ecouter('attente')], ['Réflexion', () => ecouter('reflexion')], ['Vitesse', () => ecouter('vitesse')], ['Mystère', () => ecouter('mystere')], ['Rêverie', () => ecouter('reverie')], ['Podium (4 s)', () => ecouter('podium')], ['Stop', () => ecouter(null)]] },

  { chapitre: 'Nouveau jeu : Dessine et devine', titre: 'Le dessinateur choisit entre 3 mots', tv: 'dessin-choix', tel: 'dessin-choisir', legende: 'Du plus facile au plus dur.' },
  { chapitre: 'Nouveau jeu : Dessine et devine', titre: 'Il dessine au doigt', tv: 'dessin-dessin', tel: 'dessin-dessiner', legende: 'Essaie à la souris sur le téléphone : ton dessin apparaît en direct sur la TV. Couleurs, tailles, gomme, pot de peinture.', arrivee: chargerMaison },
  { chapitre: 'Nouveau jeu : Dessine et devine', titre: 'Les autres devinent', tv: 'dessin-dessin', tel: 'dessin-deviner', legende: 'Le nombre de lettres est affiché, puis quelques lettres arrivent.', arrivee: chargerMaison },
  { chapitre: 'Nouveau jeu : Le téléphone dessiné', titre: 'Une phrase, un dessin, une phrase…', tv: 'telephone-dessine-dessin', tel: 'telephone-dessine-dessiner', legende: 'Chacun dessine la phrase du voisin, puis le suivant décrit ce qu’il voit.' },
  { chapitre: 'Nouveau jeu : Le téléphone dessiné', titre: 'Le film de la catastrophe', tv: 'telephone-dessine-film', tel: 'telephone-dessine-voter', legende: 'La TV déroule chaque carnet, puis on vote.' },
  { chapitre: 'Nouveau jeu : Menteur', titre: 'Des dés cachés, des annonces', tv: 'menteur-encheres', tel: 'menteur-jouer', legende: 'Tu vois tes dés sur ton téléphone. Surenchéris, ou crie « Menteur ! ».' },
  { chapitre: 'Nouveau jeu : Menteur', titre: 'Tout le monde montre ses dés', tv: 'menteur-revelation', tel: 'menteur-resultat', legende: 'Celui qui s’est trompé perd un dé.' },
  { chapitre: 'Nouveau jeu : La rafale', titre: '8 mini-défis à la chaîne', tv: 'rafale-jeu (foule)', tel: 'rafale-jouer (foule)', legende: 'Ici « Dans la foule » : compter les bons animaux.' },
  { chapitre: 'Nouveau jeu : La rafale', titre: 'L’intrus', tv: 'rafale-jeu (intrus)', tel: 'rafale-jouer (intrus)', legende: 'Trouver celui qui n’est pas comme les autres.' },
  { chapitre: 'Nouveau jeu : La rafale', titre: 'La couleur piège', tv: 'rafale-jeu (couleur)', tel: 'rafale-jouer (couleur)', legende: 'Le mot et sa couleur ne disent pas la même chose.' },
  { chapitre: 'Nouveau jeu : La rafale', titre: 'La mémoire', tv: 'rafale-observation (memoire)', tel: 'rafale-jouer (memoire)', legende: 'Aussi : chrono, réflexe, calcul et suite.' },
  { chapitre: 'Nouveau jeu : Vrai ou faux éclair', titre: 'Vrai ou faux ?', tv: 'vrai-faux-question', tel: 'vrai-faux-repondre', legende: 'Des affirmations très courtes, à toute vitesse.' },
  { chapitre: 'Nouveau jeu : Le sondage', titre: 'Les réponses les plus courantes', tv: 'sondage-revelation', tel: 'sondage-repondre', legende: 'Plus ta réponse est populaire, plus elle rapporte.' },
  { chapitre: 'Nouveau jeu : Dans l’ordre', titre: 'Remettre dans le bon ordre', tv: 'dans-l-ordre-question', tel: 'dans-l-ordre-repondre', legende: 'Du plus petit au plus grand, du plus ancien au plus récent…' },
  { chapitre: 'Nouveau jeu : Deux vérités, un mensonge', titre: 'Trouve le mensonge de tes amis', tv: 'deux-verites-vote', tel: 'deux-verites-voter', legende: 'Chacun écrit trois phrases sur soi, dont une fausse.' },
  { chapitre: 'Nouveau jeu : Le mot interdit', titre: 'Faire deviner sans les mots interdits', tv: 'mot-interdit-parole', tel: 'mot-interdit-parler', legende: 'Les adversaires surveillent.' },
  { chapitre: 'Nouveau jeu : Le mot interdit', titre: 'Buzzer sur une faute', tv: 'mot-interdit-parole', tel: 'mot-interdit-censurer', legende: 'Ils voient la carte et signalent chaque mot interdit.' },

  { chapitre: 'Contenu : quiz', titre: '230 questions en images', tv: 'quiz-question (images)', tel: 'quiz-repondre (images)', legende: 'Tableaux, monuments, drapeaux et silhouettes de pays, en plus de 1 200 questions écrites.' },
  { chapitre: 'Contenu : Cherche & trouve', titre: '12 scènes, contre 3 avant', legende: 'Dans le jeu, on zoome dedans depuis son téléphone.', pleines: true, colonnes: 4,
    images: ['noel', 'espace', 'chateau-hante', 'metro', 'ferme', 'ski', 'fond-marin', 'foret', 'ville', 'plage', 'stade', 'zoo'].map((nom) => `/cherche-trouve/${nom}.svg`) },
  { chapitre: 'Contenu : Cherche & trouve', titre: 'La chasse en jeu', tv: 'cherche-trouve-recherche', tel: 'cherche-trouve-recherche', legende: 'Ici, la grande ville. Zoome et déplace-toi sur le téléphone.' },
  { chapitre: 'Contenu : Nuancier', titre: '131 logos, contre 36 avant', legende: 'Un échantillon : le gris est la zone à colorier. La planche complète est à l’adresse /tv?nuancier.', colonnes: 8,
    images: ['airbnb', 'aldi', 'arte', 'axa', 'bfmtv', 'bmw', 'burger-king', 'castorama', 'decathlon', 'deezer', 'discord', 'doctolib', 'edf', 'evian', 'fanta', 'fnac', 'haribo', 'ikea', 'kfc', 'lacoste', 'leroy-merlin', 'lidl', 'milka', 'netflix', 'nutella', 'orange', 'pepsi', 'renault', 'spotify-app', 'twitch', 'vinted', 'visa'].map((nom) => `/logos/nuancier/${nom}.svg`) },
  { chapitre: 'Contenu : Qui suis-je ?', titre: '448 personnages, tous avec photo', tv: 'qui-suis-je-jeu', tel: 'qui-suis-je-repondre', legende: 'Contre 211 avant. C’est la dernière page : → revient au début.' },
];

const $ = (id) => document.getElementById(id);
const cadreTv = $('tv').firstElementChild.contentWindow;
const cadreTelephone = $('telephone').firstElementChild.contentWindow;
let courante = 0;
let sonActif = false;
let numeroCommentaire = 0;

// ---------- Actions des boutons ----------

function commenter(moment) {
  cadreTv.intervenir({ animateur: 'bavard', ambiance: { voix: true, musique: 2, sons: 2 } }, moment, `visite${numeroCommentaire++}`, { pseudo: 'Léa', animal: 'le renard' });
}

const bandeauDerniereManche = () => cadreTv.document.getElementById('derniere-manche');

function montrerDerniereManche() {
  const bandeau = bandeauDerniereManche();
  bandeau.hidden = false;
  bandeau.classList.remove('passe');
  void bandeau.offsetWidth;
  bandeau.classList.add('passe');
  commenter('derniereManche');
}

function reagir(numero) {
  const socketTv = cadreTv.eval('socket');
  for (const recevoir of socketTv.listeners('tv:reaction')) recevoir({ couleur: 1 + Math.floor(Math.random() * 10), numero });
}

async function ecouter(morceau) {
  await reglerSon(true);
  cadreTv.reglerVolumes({ musique: 2, sons: 2 });
  cadreTv.jouerMusique(morceau);
}

async function reglerSon(actif) {
  sonActif = actif;
  $('son').textContent = `Son : ${actif ? 'activé' : 'coupé'} (S)`;
  const contexte = cadreTv.eval('contexteAudio');
  await (actif ? contexte?.resume() : contexte?.suspend());
}

// ---------- Dessin d'exemple ----------

const MAISON = [
  { t: 'trait', c: 1, e: 1, p: [300, 380, 300, 640, 700, 640, 700, 380, 300, 380] },
  { t: 'trait', c: 1, e: 1, p: [250, 385, 500, 170, 750, 385, 250, 385] },
  { t: 'trait', c: 1, e: 1, p: [455, 640, 455, 500, 545, 500, 545, 640] },
  { t: 'trait', c: 1, e: 1, p: [340, 430, 410, 430, 410, 500, 340, 500, 340, 430] },
  { t: 'trait', c: 1, e: 1, p: [590, 430, 660, 430, 660, 500, 590, 500, 590, 430] },
  { t: 'trait', c: 1, e: 1, p: [0, 640, 1000, 640] },
  { t: 'pot', c: 13, x: 430, y: 420 },
  { t: 'pot', c: 4, x: 500, y: 300 },
  { t: 'pot', c: 14, x: 500, y: 570 },
  { t: 'pot', c: 6, x: 375, y: 465 },
  { t: 'pot', c: 6, x: 625, y: 465 },
  { t: 'pot', c: 8, x: 500, y: 700 },
  { t: 'trait', c: 6, e: 4, p: [860, 130] },
];

// Le même mot sur la TV et sur les deux téléphones montrés.
function preparerMaison() {
  cadreTv.eval('ecransDesJeux')['dessin-dessin'].etatMode.masque = '_A____';
  const telephones = cadreTelephone.eval('ecransTelephone');
  telephones['dessin-dessiner'].mot = 'Maison';
  Object.assign(telephones['dessin-deviner'], { pseudo: 'Léa', couleur: 1, dessinateur: 'Maximilienne', masque: '_A____' });
  // Sans salle, les traits du téléphone vont droit à la TV.
  cadreTelephone.eval('socket').emit = (evenement, contenu) => {
    if (evenement === 'direct' && contenu.operations) for (const operation of contenu.operations) cadreTv.eval('feuilleDs').appliquer(operation);
  };
}

function chargerMaison() {
  cadreTv.eval('feuilleDs').charger(MAISON);
  cadreTelephone.eval('plancheDs').charger(MAISON);
}

// ---------- Affichage ----------

function montrer(index) {
  courante = (index + pages.length) % pages.length;
  const page = pages[courante];
  $('chapitre').textContent = page.chapitre;
  $('titre').textContent = page.titre;
  $('legende').textContent = page.legende;
  $('compteur').textContent = `${courante + 1} / ${pages.length}`;
  $('avance').style.width = `${((courante + 1) / pages.length) * 100}%`;
  $('actions').replaceChildren(...(page.actions ?? []).map(([nom, action]) => {
    const bouton = document.createElement('button');
    bouton.textContent = nom;
    bouton.addEventListener('click', action);
    return bouton;
  }));

  $('galerie').hidden = !page.images;
  $('tv').hidden = Boolean(page.images);
  $('telephone').hidden = !page.tel;
  if (page.images) remplirGalerie(page);
  if (page.scene) cadreTv.montrerScene(page.scene);
  if (page.tv) cadreTv.montrerEcranDeJeu(page.tv);
  // Beaucoup d'écrans sont pris à la dernière manche : son bandeau cacherait la nouveauté.
  bandeauDerniereManche().hidden = true;
  cadreTv.cacherIntervention();
  if (page.tel) cadreTelephone.montrerEcranTelephone(page.tel);
  if (!sonActif) reglerSon(false);
  ajusterCadres();
  setTimeout(() => { if (pages[courante] === page) page.arrivee?.(); }, 300);
}

function remplirGalerie({ images, colonnes, pleines }) {
  $('galerie').className = pleines ? 'pleines' : '';
  $('galerie').style.gridTemplate = `repeat(${Math.ceil(images.length / colonnes)}, minmax(0, 1fr)) / repeat(${colonnes}, minmax(0, 1fr))`;
  $('galerie').replaceChildren(...images.map((adresse) => Object.assign(new Image(), { src: adresse, alt: adresse.split('/').pop().replace('.svg', '') })));
}

// La TV garde ses 1920 × 1080 et le téléphone ses 390 × 780 : seuls les cadres changent d'échelle.
function ajusterCadres() {
  const { width, height } = $('scenes').getBoundingClientRect();
  const avecTelephone = !$('telephone').hidden;
  const hauteurTelephone = Math.min(height, 780);
  const largeurTelephone = avecTelephone ? hauteurTelephone / 2 + 28 : 0;
  poser($('telephone'), 390, 780, hauteurTelephone / 780);
  poser($('tv'), 1920, 1080, Math.min((width - largeurTelephone) / 1928, height / 1088));
}

function poser(cadre, largeur, hauteur, echelle) {
  cadre.style.width = `${largeur * echelle}px`;
  cadre.style.height = `${hauteur * echelle}px`;
  Object.assign(cadre.firstElementChild.style, { width: `${largeur}px`, height: `${hauteur}px`, transform: `scale(${echelle})` });
}

// ---------- Navigation ----------

function touche(evenement) {
  if (['INPUT', 'TEXTAREA', 'SELECT'].includes(evenement.target.tagName)) return;
  if (['ArrowRight', 'PageDown'].includes(evenement.key)) montrer(courante + 1);
  else if (['ArrowLeft', 'PageUp'].includes(evenement.key)) montrer(courante - 1);
  else if (evenement.key.toLowerCase() === 's') reglerSon(!sonActif);
}

const cadresPrets = () => cadreTv.montrerScene
  && cadreTv.document.querySelector('.planche-sons option[value="quiz-question"]')
  && cadreTelephone.document.querySelector('.choix-demo option');

function preparerCadres() {
  if (!cadresPrets()) return setTimeout(preparerCadres, 100);
  for (const cadre of [cadreTv, cadreTelephone]) {
    const style = cadre.document.createElement('style');
    style.textContent = '.planche-sons, .choix-demo, #bandeau-son, #gain-direct { display: none !important; }';
    cadre.document.head.append(style);
  }
  preparerMaison();
  // Après un clic dans le téléphone, les flèches doivent encore tourner les pages.
  cadreTelephone.document.addEventListener('keydown', touche);
  document.addEventListener('keydown', touche);
  $('precedent').addEventListener('click', () => montrer(courante - 1));
  $('suivant').addEventListener('click', () => montrer(courante + 1));
  $('son').addEventListener('click', () => reglerSon(!sonActif));
  window.addEventListener('resize', ajusterCadres);
  // La répétition de la TV affiche sa première scène après une demi-seconde.
  setTimeout(() => montrer(0), 700);
}

ajusterCadres();
window.addEventListener('load', preparerCadres);
