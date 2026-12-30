// Visite guidée des nouveautés (/nouveautes) : flèches ← →. Les écrans sont ceux des
// répétitions générales de la TV et du téléphone, dans deux cadres.
// Les visites précédentes : /nouveautes/?chantiers (sept chantiers), /nouveautes/?avant (décembre).

// tv et tel : clés de commun/demo-etats.json. scene : bouton de la répétition de l'expédition.
const pagesPlateau = [
  { chapitre: '1. Le plateau télé', titre: 'Quiz TV a une nouvelle allure', scene: 'Arrivée', legende: 'Un logo, des projecteurs, des fonds sombres : les couleurs des réponses et les animaux ressortent. Les règles n’ont pas changé.' },
  { chapitre: '1. Le plateau télé', titre: 'Un choix de jeu qui se lit de loin', scene: 'Roue', legende: 'La roue, l’explication, la carte et la cérémonie partagent le même décor.' },
  { chapitre: '1. Le plateau télé', titre: 'Le podium', scene: 'Podium', legende: 'Les animaux montent sur les marches, avec leur vrai score.' },

  { chapitre: '2. Une couleur par famille', titre: 'Bleu : culture', tv: 'quiz-question', tel: 'quiz-repondre', legende: 'En bas, les animaux : une coche pour ceux qui ont répondu, pâles pour ceux qu’on attend.' },
  { chapitre: '2. Une couleur par famille', titre: 'Orange : vitesse', tv: 'vrai-faux-question', tel: 'vrai-faux-repondre', legende: 'Vrai ou faux, La rafale, Plus ou moins, Petit bac…' },
  { chapitre: '2. Une couleur par famille', titre: 'Violet : bluff', tv: 'menteur-encheres', tel: 'menteur-jouer', legende: 'Le bluff, Undercover, Menteur, Le village endormi…' },
  { chapitre: '2. Une couleur par famille', titre: 'Rose : rire', tv: 'rebus-question', tel: 'rebus-deviner', legende: 'Même réponse, Qui de nous ?, La légende, Rébus d’emojis…' },
  { chapitre: '2. Une couleur par famille', titre: 'Vert et turquoise : dessin, musique, images', tv: 'nuancier-choix', tel: 'nuancier-nuancier', legende: 'Dessine et devine, Blind test, Nuancier, Cherche & trouve…' },

  { chapitre: '3. Le téléphone', titre: 'Ce qu’il faut faire, en doré', tv: 'defi-encheres-encheres', tel: 'defi-encheres-encheres', legende: '« À toi de jouer » quand il faut toucher l’écran, « Regarde la TV » sinon.' },
  { chapitre: '3. Le téléphone', titre: 'Son animal réagit au résultat', tv: 'quiz-revelation', tel: 'quiz-resultat', legende: 'Content ou dépité, avec son score et son rang en dessous.' },
  { chapitre: '3. Le téléphone', titre: 'Un seul menu pour l’hôte', scene: 'Arrivée', tel: 'quiz-attente_question', legende: 'Pause, format, exclusion et fin de partie sont derrière « Menu ». Dernière page : → revient au début. Les visites précédentes : /nouveautes/?chantiers et /nouveautes/?avant.', arrivee: () => { cadreTelephone.document.getElementById('menu-hote').hidden = false; } },
];

const pagesChantiers = [
  { chapitre: '1. Exclure un joueur', titre: 'L’hôte choisit qui sort', scene: 'Arrivée', tel: 'quiz-attente_question', legende: 'Dans le menu de l’hôte, en haut de son téléphone. Le jeu continue sans attendre l’absent.', arrivee: () => montrerExclusion(false) },
  { chapitre: '1. Exclure un joueur', titre: 'Une confirmation avant', scene: 'Arrivée', tel: 'quiz-attente_question', legende: 'Le téléphone exclu revient à l’écran de connexion, avec un message. Il ne se reconnecte pas tout seul, mais peut rejoindre à neuf.', arrivee: () => montrerExclusion(true) },
  { chapitre: '2. Compteurs de contenu', titre: 'Combien de questions reste-t-il ?', legende: 'Dans admin.html : choisis le dossier data, la page compte tout, avec le détail par catégorie ou par niveau.', images: ['/nouveautes/compteurs.jpg'], colonnes: 1 },

  { chapitre: '3. La suite infernale', titre: 'Regarde et écoute', tv: 'suite-infernale-ecoute', tel: 'suite-infernale-ecouter', legende: 'La TV joue une suite de couleurs et de notes. Elle s’allonge à chaque manche. Chaque couleur a aussi sa forme. (Dans la visite, la TV et le téléphone ne montrent pas toujours la même manche.)' },
  { chapitre: '3. La suite infernale', titre: 'Refais-la de mémoire', tv: 'suite-infernale-jeu', tel: 'suite-infernale-jouer', legende: 'Le serveur vérifie chaque touche. Personne n’est éliminé.' },
  { chapitre: '4. Plus ou moins', titre: 'Plus haut ou plus bas ?', tv: 'plus-ou-moins-question (valeurs)', tel: 'plus-ou-moins-repondre (valeurs)', legende: '305 valeurs vérifiées, chacune avec sa source : altitudes, dates, superficies…' },
  { chapitre: '4. Plus ou moins', titre: 'Exacte ou fausse ?', tv: 'plus-ou-moins-question (equation)', tel: 'plus-ou-moins-repondre (equation)', legende: 'Des équations inventées par le serveur, sur trois niveaux. Une variante, l’autre, ou les deux.' },
  { chapitre: '4. Plus ou moins', titre: 'La vitesse paie', tv: 'plus-ou-moins-revelation (valeurs)', tel: 'plus-ou-moins-resultat (valeurs)', legende: 'Répondre au dernier moment ne rapporte presque rien. Les séries de bonnes réponses donnent un bonus.' },
  { chapitre: '5. Rébus d’emojis', titre: 'Des emojis, une réponse', tv: 'rebus-question', tel: 'rebus-deviner', legende: '267 rébus en six catégories. Autant d’essais que tu veux, et deux indices en route.' },
  { chapitre: '5. Rébus d’emojis', titre: 'La réponse, et les perles', tv: 'rebus-revelation', tel: 'rebus-resultat', legende: 'Fautes, accents et articles pardonnés. Les réponses ratées sont montrées à la fin.' },

  { chapitre: '6. Barnabé', titre: 'Un nouveau Barnabé', scene: 'Barnabé', legende: 'Il respire, cligne des yeux au hasard, penche la tête. Huit expressions, neuf gestes.', actions: [
    ['Saluer', () => gesteDeBarnabe('saluer')], ['Applaudir', () => gesteDeBarnabe('applaudir')], ['Sauter', () => gesteDeBarnabe('sauter')], ['Ricaner', () => gesteDeBarnabe('ricaner')], ['Chercher', () => gesteDeBarnabe('chercher')], ['Hausser les ailes', () => gesteDeBarnabe('hausser')], ['Sursauter', () => gesteDeBarnabe('sursaut')]] },
  { chapitre: '6. Barnabé', titre: 'Il réagit en pleine partie', tv: 'quiz-revelation', tel: 'quiz-resultat', legende: 'Son bec bouge quand il parle. Bavard, discret et muet marchent toujours.', actions: [
    ['Remontée', () => commenter('remontee')], ['Déconnexion', () => commenter('deconnexion')], ['Le dernier', () => commenter('dernier')], ['Tous faux', () => commenter('tousRates')], ['Tous justes', () => commenter('tousJustes')]], arrivee: () => commenter('remontee') },

  { chapitre: '7. Le village endormi', titre: 'Sept cartes, dessinées pour le jeu', legende: 'L’hôte choisit lesquelles, et combien. Le serveur refuse une composition injouable et en propose une.', cartes: ['villageois', 'loup', 'voyante', 'sorciere', 'chasseur', 'garde', 'bouffon', null], colonnes: 4 },
  { chapitre: '7. Le village endormi', titre: 'Les cartes volent vers les joueurs', tv: 'village-endormi-distribution (distribution)', tel: 'village-endormi-carte', legende: 'Sur le téléphone, maintiens la carte pour la retourner. Lâche, elle se cache.' },
  { chapitre: '7. Le village endormi', titre: 'La nuit, tous les téléphones se ressemblent', tv: 'village-endormi-nuit (nuit1)', tel: 'village-endormi-nuit', legende: 'Tout le monde touche un nom, au même moment, deux fois. Impossible de repérer un loup.' },
  { chapitre: '7. Le village endormi', titre: 'Au matin…', tv: 'village-endormi-jour (aube)', tel: 'village-endormi-ecouter', legende: 'La carte d’un éliminé se retourne. Celles des vivants, jamais.' },
  { chapitre: '7. Le village endormi', titre: 'Débat, puis vote', tv: 'village-endormi-jour (verdict)', tel: 'village-endormi-voter', legende: 'On voit ensuite qui a voté contre qui.' },
  { chapitre: '7. Le village endormi', titre: 'Éliminé, mais pas perdu', tv: 'village-endormi-jour (debat)', tel: 'village-endormi-elimine', legende: 'On suit la partie sans agir. En maintenant le bouton, on voit qui est qui.' },
  { chapitre: '7. Le village endormi', titre: 'La fin : tout le monde se dévoile', tv: 'village-endormi-fin (fin)', tel: 'village-endormi-resultat', legende: 'C’est la dernière page : → revient au début. La visite de décembre est à l’adresse /nouveautes/?avant.' },
];

const pagesDeDecembre = [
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

const adresse = new URLSearchParams(location.search);
const visitesPassees = adresse.has('avant') ? pagesDeDecembre : pagesChantiers;
const pages = adresse.has('avant') || adresse.has('chantiers') ? visitesPassees : pagesPlateau;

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

const gesteDeBarnabe = (geste) => cadreTv.document.querySelectorAll('.planche-barnabe .hibou').forEach((hibou) => cadreTv.faireGeste(hibou, geste));

function montrerExclusion(confirmer) {
  const noms = ['Sam', 'Noa', 'Paul', 'Inès', 'Hugo'];
  cadreTelephone.afficherExclusion({ joueursSalle: noms.map((pseudo, i) => ({ id: pseudo, pseudo, couleur: i + 2, connecte: pseudo !== 'Paul' })), peutTerminer: true });
  const document = cadreTelephone.document;
  document.getElementById('panneau-joueurs').hidden = false;
  if (confirmer) document.querySelectorAll('.bouton-exclure')[2].click();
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
  changerMonde(mondeDuJeu(Object.values(MONDES).flat().find((mode) => page.tv?.startsWith(`${mode}-`))));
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

  const enGalerie = Boolean(page.images || page.cartes);
  $('galerie').hidden = !enGalerie;
  $('tv').hidden = enGalerie;
  $('telephone').hidden = !page.tel;
  cadreTelephone.fermerExclusion();
  cadreTelephone.document.getElementById('menu-hote').hidden = true;
  if (enGalerie) remplirGalerie(page);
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

function remplirGalerie({ images, cartes, colonnes, pleines }) {
  $('galerie').className = pleines ? 'pleines' : '';
  $('galerie').style.gridTemplate = `repeat(${Math.ceil((images ?? cartes).length / colonnes)}, minmax(0, 1fr)) / repeat(${colonnes}, minmax(0, 1fr))`;
  if (cartes) $('galerie').innerHTML = cartes.map((role) => (role ? cadreTv.carteVillage(role) : cadreTv.dosVillage())).join('');
  else $('galerie').replaceChildren(...images.map((adresse) => Object.assign(new Image(), { src: adresse, alt: adresse.split('/').pop().replace('.svg', '') })));
}

// La TV garde ses 1920 × 1080 et le téléphone ses 390 × 780 : seuls les cadres changent d'échelle.
function ajusterCadres() {
  const { width, height } = $('scenes').getBoundingClientRect();
  const avecTelephone = !$('telephone').hidden;
  const hauteurTelephone = Math.min(height - 12, 780);
  const largeurTelephone = avecTelephone ? hauteurTelephone / 2 + 52 : 0;
  poser($('telephone'), 390, 780, hauteurTelephone / 780);
  poser($('tv'), 1920, 1080, Math.min((width - largeurTelephone) / 1928, (height - 12) / 1080));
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
