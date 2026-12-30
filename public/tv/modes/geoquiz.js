// Écrans du GéoQuiz sur la TV. Les outils communs (pastille, chrono, classement…) viennent
// de tv.js ; L vient de Leaflet (CDN). La TV n'est jamais manipulée : la carte est figée.

const TUILES_GQ = 'https://{s}.basemaps.cartocdn.com/light_nolabels/{z}/{x}/{y}{r}.png?key={cle}';
const ATTRIBUTION_GQ = '&copy; OpenStreetMap &copy; CARTO';
const ZOOM_MAX_GQ = 10;
// Le classement arrive après 5 s (geoquiz.css) : la carte se recadre alors à droite de lui.
const DELAI_CLASSEMENT_GQ_MS = 5000;
const LARGEUR_CLASSEMENT_GQ = 1100;
// Durée d'une photo du diaporama : 4 photos passent en 24 s, avant la fin du chrono le plus court (30 s).
const DUREE_PHOTO_GQ_MS = 6000;
const DUREE_FONDU_GQ_MS = 800; // transition de .gq-diapo dans geoquiz.css

const formatKmTv = new Intl.NumberFormat('fr-FR', { maximumFractionDigits: 0 });
const diaporamaGq = document.getElementById('gq-diaporama');
const photoAbsenteGq = document.getElementById('gq-photo-absente');

let carteGq = null;
let calqueGq = null;
let minuteurRecadrageGq = null;
// Première photo du diaporama en cours, ou null : un nouveau diaporama arrête le précédent.
let diaporamaEnCoursGq = null;

// ---------- Devinette : le diaporama des photos en plein écran ----------

const attendreGq = (ms) => new Promise((suite) => { setTimeout(suite, ms); });

// L'image une fois prête à s'afficher sans à-coup, ou null si elle est introuvable.
async function chargerPhotoGq({ image }) {
  const element = new Image();
  element.className = 'gq-diapo';
  element.alt = '';
  element.src = image;
  try {
    await element.decode();
    return element;
  } catch {
    return null;
  }
}

// Fondu : la nouvelle photo apparaît par-dessus l'ancienne, retirée ensuite.
// Une photo en hauteur est montrée entière (sur fond sombre), une photo en largeur remplit l'écran.
function montrerPhotoGq(element) {
  const anciennes = [...diaporamaGq.children];
  element.classList.toggle('portrait', element.naturalHeight > element.naturalWidth);
  diaporamaGq.append(element);
  setTimeout(() => anciennes.forEach((ancienne) => ancienne.remove()), DUREE_FONDU_GQ_MS);
}

// Fait défiler les photos en boucle, sans crédit : un nom d'auteur donnerait un indice. La suivante se charge pendant que
// l'actuelle est à l'écran ; une photo introuvable est sautée.
async function lancerDiaporamaGq(photos) {
  const cle = photos[0].image;
  // Il s'arrête aussi quand la devinette quitte l'écran (l'hôte termine la partie).
  const arrete = () => {
    if (diaporamaEnCoursGq === cle && diaporamaGq.closest('main').hidden) diaporamaEnCoursGq = null;
    return diaporamaEnCoursGq !== cle;
  };
  diaporamaEnCoursGq = cle;
  diaporamaGq.replaceChildren();
  photoAbsenteGq.hidden = true;
  let finPhotoA = 0;
  let echecs = 0;
  for (let i = 0; echecs < photos.length; i = (i + 1) % photos.length) {
    const element = await chargerPhotoGq(photos[i]);
    if (arrete()) return;
    if (!element) {
      echecs += 1;
      continue;
    }
    echecs = 0;
    await attendreGq(Math.max(0, finPhotoA - Date.now()));
    if (arrete()) return;
    montrerPhotoGq(element);
    if (photos.length === 1) return;
    finPhotoA = Date.now() + DUREE_PHOTO_GQ_MS;
  }
  photoAbsenteGq.hidden = diaporamaGq.children.length > 0;
}

function afficherDevinetteGeoquiz(salle, nouvelleEtape) {
  const { numero, total, photos, ontRepondu } = salle.etatMode;
  if (nouvelleEtape) document.getElementById('gq-numero-devinette').textContent = `Manche ${numero}/${total}`;
  if (diaporamaEnCoursGq !== photos[0].image) lancerDiaporamaGq(photos);
  afficherAttenteReponses(salle, nouvelleEtape, {
    barre: 'gq-barre-temps', chrono: 'gq-chrono', pastilles: 'gq-ont-repondu',
  }, ontRepondu);
}

// Pendant la révélation, la première photo de la manche suivante est déjà téléchargée.
function prechargerPhotoGeoquiz(photoSuivante) {
  if (photoSuivante) new Image().src = photoSuivante.image;
}

// ---------- Révélation : la carte des pins ----------

// Les licences demandent de citer les auteurs : tous les crédits du diaporama, une fois le lieu connu.
function texteCredits(photos) {
  const credits = [...new Set(photos.map(({ auteur, licence }) => `${auteur} (${licence})`))];
  return `Photo${photos.length > 1 ? 's' : ''} : ${credits.join(', ')}, Wikimedia Commons`;
}

function creerCarteGeoquiz(cle) {
  carteGq = L.map('gq-carte', {
    zoomControl: false,
    dragging: false,
    touchZoom: false,
    doubleClickZoom: false,
    scrollWheelZoom: false,
    boxZoom: false,
    keyboard: false,
    zoomSnap: 0.25,
    maxZoom: ZOOM_MAX_GQ,
  });
  L.tileLayer(TUILES_GQ, { attribution: ATTRIBUTION_GQ, subdomains: 'abcd', maxZoom: ZOOM_MAX_GQ, cle }).addTo(carteGq);
  carteGq.attributionControl.setPrefix(false);
  calqueGq = L.layerGroup().addTo(carteGq);
}

// Les tracés SVG de Leaflet ne lisent pas les variables CSS : on prend la vraie couleur.
function couleurJoueurGq(couleur) {
  return getComputedStyle(document.documentElement).getPropertyValue(`--joueur-${couleur}`).trim();
}

// Le pin décalé d'un tour du monde si besoin, pour que la ligne prenne le plus court chemin.
function pinCoteLieuGq(pin, lieu) {
  let ecart = pin.lng - lieu.lng;
  while (ecart > 180) ecart -= 360;
  while (ecart < -180) ecart += 360;
  return L.latLng(pin.lat, lieu.lng + ecart);
}

function iconeJoueurGq(joueur) {
  const element = pastilleIsolee(joueur);
  element.classList.add('gq-pin-joueur');
  return L.divIcon({ className: 'gq-icone', html: element.outerHTML, iconSize: [72, 72], iconAnchor: [36, 36] });
}

function iconeLieuGq() {
  return L.divIcon({ className: 'gq-icone', html: '<span class="gq-pin-lieu"></span>', iconSize: [80, 80], iconAnchor: [40, 80] });
}

// Renvoie les points à cadrer : le vrai lieu et tous les pins.
function dessinerResultatsGq(salle) {
  const { lieu, resultats } = salle.etatMode;
  const joueurDe = (id) => salle.joueurs.find((joueur) => joueur.id === id);
  calqueGq.clearLayers();
  const points = [L.latLng(lieu.lat, lieu.lng)];
  for (const ligne of resultats) {
    const joueur = joueurDe(ligne.id);
    if (!joueur) continue;
    const pin = pinCoteLieuGq(ligne, lieu);
    points.push(pin);
    L.polyline([pin, points[0]], {
      color: couleurJoueurGq(joueur.couleur), weight: 6, dashArray: '14 12', interactive: false,
    }).addTo(calqueGq);
    L.marker(pin, { icon: iconeJoueurGq(joueur), interactive: false }).addTo(calqueGq);
  }
  // Le vrai lieu par-dessus les pins.
  L.marker(points[0], { icon: iconeLieuGq(), interactive: false, zIndexOffset: 1000 }).addTo(calqueGq);
  return L.latLngBounds(points);
}

// Avant le classement : toute la carte. Après : la partie droite, à côté du classement.
const CADRAGE_PLEIN_GQ = { paddingTopLeft: [160, 220], paddingBottomRight: [160, 160], maxZoom: 6 };
const CADRAGE_A_COTE_GQ = { paddingTopLeft: [LARGEUR_CLASSEMENT_GQ + 60, 220], paddingBottomRight: [120, 160], maxZoom: 6 };

function afficherRevelationGeoquiz(salle, nouvelleEtape) {
  const { numero, total, lieu, photos, cleCarte, photoSuivante } = salle.etatMode;
  diaporamaEnCoursGq = null;
  if (nouvelleEtape) {
    sonner('revelation');
    document.getElementById('gq-numero-revelation').textContent = `Manche ${numero}/${total}`;
    document.getElementById('gq-lieu').replaceChildren(texte('gq-nom-lieu', lieu.nom), texte('gq-pays', ` · ${lieu.pays}`));
    document.getElementById('gq-credit-revelation').textContent = texteCredits(photos);
    dessinerCarteGq(salle, cleCarte);
  }
  prechargerPhotoGeoquiz(photoSuivante);
  const classement = document.getElementById('gq-classement');
  // Après un rechargement de la TV, le classement est là tout de suite.
  classement.style.animationDelay = premierEtatRecu ? '0s' : '';
  classement.replaceChildren(...lignesClassementGq(salle));
}

function dessinerCarteGq(salle, cle) {
  const element = document.getElementById('gq-carte');
  if (typeof L === 'undefined') {
    element.textContent = 'Carte indisponible. Bonne chance.';
    return;
  }
  if (!carteGq) creerCarteGeoquiz(cle);
  carteGq.invalidateSize();
  const bornes = dessinerResultatsGq(salle);
  clearTimeout(minuteurRecadrageGq);
  // Après un rechargement de la TV, le classement est déjà là : on cadre tout de suite à côté.
  if (premierEtatRecu) {
    carteGq.fitBounds(bornes, CADRAGE_A_COTE_GQ);
    return;
  }
  carteGq.fitBounds(bornes, CADRAGE_PLEIN_GQ);
  minuteurRecadrageGq = setTimeout(
    () => carteGq.flyToBounds(bornes, { ...CADRAGE_A_COTE_GQ, duration: 1.2 }),
    DELAI_CLASSEMENT_GQ_MS,
  );
}

function texteDistanceGq(km) {
  if (km === undefined) return '';
  return km < 1 ? '< 1 km' : `${formatKmTv.format(km)} km`;
}

// Le classement général commun, avec la distance de la manche avant le score.
function lignesClassementGq(salle) {
  const { classement, resultats, sansReponse } = salle.etatMode;
  return classement.map((ligne) => {
    const element = ligneClassement(ligne, true);
    const resultat = resultats.find((r) => r.id === ligne.id);
    let distance = '';
    if (resultat) distance = texteDistanceGq(resultat.km);
    else if (sansReponse.includes(ligne.id)) distance = 'pas de pin';
    element.querySelector('.score').before(texte('gq-distance', distance));
    return element;
  });
}

modesTv.geoquiz = {
  devinette: afficherDevinetteGeoquiz,
  revelation: afficherRevelationGeoquiz,
};
