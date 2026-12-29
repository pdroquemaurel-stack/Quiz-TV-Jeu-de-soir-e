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
  else document.body.append(ecran);
  // L'élément data-champ="texte" de cet écran : champ.texte.
  const champ = {};
  for (const element of ecran.querySelectorAll('[data-champ]')) champ[element.dataset.champ] = element;
  return champ;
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
