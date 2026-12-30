// Écrans des modes de décembre 2026 : chaque mode écrit les siens dans son propre script,
// sans toucher aux index.html. Partagé par la TV et le téléphone.

// Ajoute <main data-ecran="nom">, caché. Les éléments à remplir portent data-champ.
function ajouterEcran(nom, html, classe = '') {
  const ecran = document.createElement('main');
  ecran.dataset.ecran = nom;
  ecran.className = classe;
  ecran.hidden = true;
  ecran.innerHTML = html;
  const scene = document.getElementById('scene');
  if (scene) scene.insertBefore(ecran, document.getElementById('qr-coin'));
  else document.getElementById('reactions').before(ecran);
  // L'élément data-champ="texte" de cet écran : champ.texte.
  const champ = {};
  for (const element of ecran.querySelectorAll('[data-champ]')) champ[element.dataset.champ] = element;
  return champ;
}

// Espaces insécables devant « ? », « ! », « : » et dans les guillemets : aucun signe seul à la ligne.
const insecables = (texte) => texte.replace(/ ([?!:;»])/g, '\u00a0$1').replace(/« /g, '«\u00a0');

function typographier(ecran) {
  const textes = document.createTreeWalker(ecran, NodeFilter.SHOW_TEXT);
  while (textes.nextNode()) {
    const corrige = insecables(textes.currentNode.nodeValue);
    if (corrige !== textes.currentNode.nodeValue) textes.currentNode.nodeValue = corrige;
  }
}

// Un élément avec une classe, un texte et des enfants.
function creer(balise, classe = '', contenu = '', ...enfants) {
  const element = document.createElement(balise);
  if (classe) element.className = classe;
  element.textContent = contenu;
  element.append(...enfants);
  return element;
}

// Le haut habituel d'un écran de TV : numéro, barre de temps et chrono.
const HAUT_TV = `<div class="tv-haut">
  <p class="numero" data-champ="numero"></p>
  <div class="barre-temps"><div class="barre-temps-remplie" data-champ="barre"></div></div>
  <p class="chrono" data-champ="chrono"></p>
</div>`;

// Remplit ce haut. La barre ne repart qu'à une nouvelle étape.
function remplirHaut(champ, texteNumero, tempsRestantMs, nouvelleEtape) {
  champ.numero.textContent = texteNumero;
  if (nouvelleEtape) viderBarreTemps(champ.barre, tempsRestantMs);
  lancerChrono(champ.chrono, tempsRestantMs);
}

// ---------- TV ----------

// L'attente des réponses : barre, chrono et étiquettes de ceux qui ont répondu.
// À mettre dans l'écran : HAUT_TV et ETIQUETTES_TV.
const ETIQUETTES_TV = '<ul class="etiquettes ont-repondu" data-champ="pastilles"></ul>';

function afficherReponses(champ, salle, nouvelleEtape, texteNumero, ontRepondu, concernes = salle.joueurs) {
  if (nouvelleEtape) {
    sonner('etape');
    champ.pastilles.replaceChildren();
  }
  remplirHaut(champ, texteNumero, salle.etatMode.tempsRestantMs, nouvelleEtape);
  if (remplirPresence(champ.pastilles, concernes, ontRepondu) > 0) sonner('reponse');
}

// ---------- Téléphone ----------

// Le score et le rang du joueur, en deux tuiles.
const BILAN_JOUEUR = '<div class="bilan-joueur"><p>Score<strong data-champ="score"></strong></p><p>Rang<strong data-champ="rang"></strong></p></div>';

function remplirBilan(champ, vue) {
  champ.score.textContent = vue.score;
  champ.rang.textContent = texteRang(vue.rang);
}

// Le résultat d'une manche : une carte (verte si `juste`, sans couleur si `neutre`), un détail, le rang, « Suivant » pour l'hôte.
// Renvoie la fonction qui remplit l'écran.
function ecranResultat(nom) {
  const champ = ajouterEcran(nom, `<div class="carte-resultat" data-champ="carte"></div><p class="gros-texte" data-champ="detail"></p>
    ${BILAN_JOUEUR}<button class="bouton en-bas" data-champ="suivant">Suivant</button>`);
  champ.suivant.addEventListener('click', envoyerSuivant);
  return (vue, { titre, juste = false, neutre = false, detail = '' }) => {
    champ.carte.textContent = titre;
    champ.carte.classList.toggle('juste', juste);
    champ.carte.classList.toggle('neutre', neutre);
    champ.detail.textContent = detail;
    remplirBilan(champ, vue);
    champ.suivant.hidden = !vue.estHote;
  };
}

// Un écran d'attente, avec « Suivant » pour l'hôte si demandé.
function ecranPatience(nom, { suivant = false } = {}) {
  const champ = ajouterEcran(nom, `<p class="gros-texte" data-champ="texte"></p><p class="discret" data-champ="detail"></p>
    ${suivant ? '<button class="bouton secondaire en-bas" data-champ="suivant">Suivant</button>' : ''}`);
  champ.suivant?.addEventListener('click', envoyerSuivant);
  return (vue, texte, detail = '') => {
    champ.texte.textContent = texte;
    champ.detail.textContent = detail;
    if (champ.suivant) champ.suivant.hidden = !vue.estHote;
  };
}

// Un formulaire d'un seul champ. Il se vide quand `cle` change, pas à chaque état reçu.
const formulaireTexte = (max, bouton) => `<form class="ds-form en-bas" data-champ="formulaire">
  <input class="champ-mot" data-champ="saisie" maxlength="${max}" autocomplete="off" enterkeyhint="send" aria-label="Ta réponse">
  <button class="bouton">${bouton}</button></form>`;

function viderSiNouveau(saisie, cle) {
  if (saisie.dataset.cle === cle) return;
  saisie.dataset.cle = cle;
  saisie.value = '';
}

// ---------- TV : question et révélation des jeux rapides ----------

// À gauche ce que le jeu révèle (data-champ="corps"), à droite le classement.
const REVELATION_TV = `<div class="tv-haut jr-haut"><p class="numero" data-champ="numero"></p><h1 class="jr-titre" data-champ="titre"></h1></div>
  <div class="jr-deux"><div class="jr-corps" data-champ="corps"></div>
  <ol class="classement classement-colonne jr-classement" data-champ="classement"></ol></div>`;

function afficherRevelation(champ, salle, numero, titre, corps) {
  champ.numero.textContent = numero;
  champ.titre.textContent = titre;
  champ.corps.replaceChildren(...corps);
  champ.classement.replaceChildren(...salle.etatMode.classement.map((ligne) => ligneClassement(ligne, true)));
}

const joueurDeSalle = (salle, joueurId) => salle.joueurs.find((joueur) => joueur.id === joueurId);

// Les animaux de plusieurs joueurs, côte à côte.
const pastillesDe = (salle, ids) => creer('span', 'jr-pastilles', '', ...ids.map((joueurId) => pastille(joueurDeSalle(salle, joueurId).couleur)));
