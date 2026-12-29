// Écrans de La suite infernale sur la TV.

const PADS_SI = [0, 1, 2, 3].map((n) => `<div class="si-pad fond-choix-${n}"><span class="forme choix-${n}"></span></div>`).join('');
const ecouteSi = ajouterEcran('suite-infernale-ecoute', `<div class="tv-haut"><p class="numero" data-champ="numero"></p><h1 class="jr-titre" data-champ="titre"></h1></div>
  <div class="si-pads" data-champ="pads">${PADS_SI}</div>`);
const jeuSi = ajouterEcran('suite-infernale-jeu', `${HAUT_TV}<h1 class="jr-titre centre" data-champ="titre"></h1><ul class="si-lignes a-resserrer" data-champ="lignes"></ul>`);
const revelationSi = ajouterEcran('suite-infernale-revelation', REVELATION_TV);

// ---------- La TV joue la suite ----------

let minuteursSi = [];
// La dernière couleur entendue, « manche:place » : un état reçu en route ne la rejoue pas.
let jouesSi = new Set();

function arreterSuiteSi() {
  minuteursSi.forEach(clearTimeout);
  minuteursSi = [];
  for (const pad of ecouteSi.pads.children) pad.classList.remove('allume');
}

// Chaque couleur à son heure, comptée depuis le début de l'écoute sur le serveur : après un
// rechargement ou une pause, la suite reprend au bon endroit.
function jouerSuiteSi({ numero, suite, delaiMs, rythmeMs, tempsEcouleMs }) {
  arreterSuiteSi();
  suite.forEach((couleur, place) => {
    const debut = delaiMs + place * rythmeMs - tempsEcouleMs;
    const fin = debut + rythmeMs * 0.72;
    if (fin <= 0) return;
    const pad = ecouteSi.pads.children[couleur];
    minuteursSi.push(setTimeout(() => {
      pad.classList.add('allume');
      const cle = `${numero}:${place}`;
      if (!jouesSi.has(cle)) jouerSon('touche', { couleur });
      jouesSi.add(cle);
    }, Math.max(0, debut)));
    minuteursSi.push(setTimeout(() => pad.classList.remove('allume'), fin));
  });
}

const TITRES_SI = ['Regardez bien. Une seule fois.', 'La même, avec une de plus.', 'Encore une de plus. Désolé.', 'Elle s\'allonge. C\'est le principe.'];

function titreSi({ numero, longueur, recommence }) {
  if (recommence) return numero === 1 ? `${longueur} couleurs pour commencer` : 'Personne ? Nouvelle suite, plus courte.';
  return `${longueur} couleurs. ${TITRES_SI[numero % TITRES_SI.length]}`;
}

// ---------- Les joueurs la refont ----------

function ligneSi(salle, { joueurId, nombre, fini, juste }, longueur) {
  const joueur = joueurDeSalle(salle, joueurId);
  const jauge = creer('span', 'si-jauge', '', creer('i'));
  jauge.firstChild.style.transform = `scaleX(${nombre / longueur})`;
  let etat = `${nombre}/${longueur}`;
  if (fini) etat = juste ? '✔' : '✖';
  const ligne = creer('li', `si-ligne ${fini ? (juste ? 'juste' : 'rate') : ''}`, '', pastille(joueur.couleur), creer('span', 'pseudo', joueur.pseudo), jauge, creer('strong', '', etat));
  griserSiDeconnecte(ligne, joueur);
  return ligne;
}

const carreSi = (couleur) => {
  const carre = creer('span', `si-carre fond-choix-${couleur}`);
  carre.append(creer('span', `forme choix-${couleur}`));
  return carre;
};

function annonceSuiteSi(encore, reussie) {
  if (!encore) return 'C\'était la dernière. Vos neurones vous remercient.';
  return reussie ? 'La prochaine aura une couleur de plus.' : 'On repart sur une suite plus courte.';
}

let finisSi = 0;

modesTv['suite-infernale'] = {
  ecoute(salle, nouvelleEtape) {
    const { numero, total } = salle.etatMode;
    if (nouvelleEtape) jouesSi = new Set();
    finisSi = 0;
    ecouteSi.numero.textContent = `Manche ${numero}/${total}`;
    ecouteSi.titre.textContent = titreSi(salle.etatMode);
    jouerSuiteSi(salle.etatMode);
  },
  jeu(salle, nouvelleEtape) {
    const { numero, total, lignes, longueur, tempsRestantMs } = salle.etatMode;
    arreterSuiteSi();
    if (nouvelleEtape) sonner('lancement');
    remplirHaut(jeuSi, `Manche ${numero}/${total}`, tempsRestantMs, nouvelleEtape);
    jeuSi.titre.textContent = `À vous ! ${longueur} couleurs, dans l'ordre`;
    jeuSi.lignes.classList.toggle('deux', lignes.length > 5);
    jeuSi.lignes.replaceChildren(...lignes.map((ligne) => ligneSi(salle, ligne, longueur)));
    const finis = lignes.filter(({ fini }) => fini).length;
    if (finis > finisSi) sonner('reponse');
    finisSi = finis;
  },
  revelation(salle, nouvelleEtape) {
    const { numero, total, lignes, suite } = salle.etatMode;
    if (!nouvelleEtape) return;
    const justes = lignes.filter(({ juste }) => juste).map(({ joueurId }) => joueurId);
    const loin = Math.max(0, ...lignes.filter(({ juste }) => !juste).map(({ nombre }) => nombre));
    sonner(justes.length ? 'revelation' : 'rate');
    afficherRevelation(revelationSi, salle, `Manche ${numero}/${total}`, justes.length ? 'La suite, la voici' : 'Personne. Pas un seul.', [
      creer('p', 'si-solution', '', ...suite.map(carreSi)),
      justes.length ? creer('p', 'jr-detail', 'Sans faute ', pastillesDe(salle, justes)) : creer('p', 'jr-detail', `Le plus loin : ${loin} sur ${suite.length}`),
      creer('p', 'jr-discret', annonceSuiteSi(numero < total, justes.length > 0)),
    ]);
  },
  mettreEnPause: arreterSuiteSi,
};
