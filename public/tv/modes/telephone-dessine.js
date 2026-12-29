// Écrans du téléphone dessiné sur la TV. Les dessins d'une chaîne arrivent en une fois, à la
// demande (événement « direct »), et se redessinent trait par trait sous les yeux de tous.

const ecritureTd = ajouterEcran('telephone-dessine-ecriture', `${HAUT_TV}<h1 class="question rebond" data-champ="titre"></h1><p class="attente" data-champ="detail"></p>${ETIQUETTES_TV}`);
const dessinTd = ajouterEcran('telephone-dessine-dessin', `${HAUT_TV}<h1 class="question rebond" data-champ="titre"></h1><p class="attente" data-champ="detail"></p>${ETIQUETTES_TV}`);
const filmTd = ajouterEcran('telephone-dessine-film', `<div class="tv-haut"><p class="numero" data-champ="numero"></p><h1 class="td-auteur" data-champ="auteur"></h1></div>
  <div class="td-scene"><p class="td-bulle" data-champ="bulle"></p><div class="ds-cadre petit" data-champ="cadre"><canvas data-champ="feuille"></canvas></div></div>`);
const voteTd = ajouterEcran('telephone-dessine-vote', `${HAUT_TV}<div class="td-bande" data-champ="bande"></div><p class="attente">Votez pour le meilleur moment. Ou le pire, c'est pareil.</p>${ETIQUETTES_TV}`);
const bilanTd = ajouterEcran('telephone-dessine-bilan', `<div class="tv-haut"><h1 class="td-auteur" data-champ="titre"></h1></div>
  <div class="td-bande" data-champ="bande"></div><ol class="etiquettes td-classement" data-champ="classement"></ol>`);

const feuilleTd = new Feuille(filmTd.feuille);
let chaineTd = { cle: null, dessins: [] };
let animationTd = null;

socket.on('direct', ({ cle, chaine }) => {
  if (!chaine) return;
  chaineTd = { cle, dessins: chaine };
  if (derniereSalleTd) afficherDessinsTd(derniereSalleTd, true);
});
let derniereSalleTd = null;

function suivreChaineTd(salle) {
  derniereSalleTd = salle;
  if (chaineTd.cle === salle.etatMode.indexChaine) return;
  chaineTd = { cle: salle.etatMode.indexChaine, dessins: [] };
  socket.emit('direct', { demander: true });
}

// Redessine en 4 secondes : les points sont rejoués par paquets, à chaque image.
function rejouerTd(operations) {
  cancelAnimationFrame(animationTd);
  feuilleTd.charger([]);
  const morceaux = operations.flatMap((operation) => {
    if (operation.t !== 'trait') return [operation];
    const suites = [{ ...operation, p: operation.p.slice(0, 2) }];
    for (let i = 2; i < operation.p.length; i += 8) suites.push({ t: 'suite', p: operation.p.slice(i, i + 8) });
    return suites;
  });
  const debut = performance.now();
  let fait = 0;
  const image = () => {
    const but = Math.min(morceaux.length, Math.ceil(((performance.now() - debut) / 4000) * morceaux.length));
    for (; fait < but; fait++) feuilleTd.appliquer(morceaux[fait]);
    if (fait < morceaux.length) animationTd = requestAnimationFrame(image);
  };
  image();
}

function vignetteTd({ auteur, texte: phrase, votes }, index) {
  const carte = creer('div', `td-vignette${votes ? ' votee' : ''}`);
  if (phrase === null) {
    const canvas = document.createElement('canvas');
    new Feuille(canvas).charger(chaineTd.dessins[index] ?? []);
    carte.append(canvas);
  } else carte.append(creer('p', 'td-phrase', phrase));
  carte.append(creer('p', 'td-nom', auteur));
  if (votes) carte.append(creer('p', 'td-votes', `♥ ${votes}`));
  return carte;
}

// Les dessins de l'écran en cours ; refait quand ils arrivent après l'écran.
function afficherDessinsTd(salle, nouveau) {
  const { phase, indexMaillon, maillon, maillons } = salle.etatMode;
  if (!nouveau) return;
  if (phase === 'film' && maillon.texte === null) rejouerTd(chaineTd.dessins[indexMaillon] ?? []);
  const champ = { vote: voteTd, bilan: bilanTd }[phase];
  champ?.bande.classList.toggle('serree', maillons.length > 5);
  champ?.bande.replaceChildren(...maillons.map(vignetteTd));
}

function afficherAttenteTd(champ, titre, detail) {
  return (salle, nouvelleEtape) => {
    const { numero, etapes, ontRepondu } = salle.etatMode;
    derniereSalleTd = null;
    chaineTd = { cle: null, dessins: [] };
    afficherReponses(champ, salle, nouvelleEtape, `Étape ${numero}/${etapes}`, ontRepondu);
    champ.titre.textContent = titre(numero);
    champ.detail.textContent = detail;
  };
}

function afficherFilmTd(salle, nouvelleEtape) {
  const { indexChaine, total, proprietaire, indexMaillon, maillon } = salle.etatMode;
  suivreChaineTd(salle);
  filmTd.numero.textContent = `Chaîne ${indexChaine + 1}/${total}`;
  const estTexte = maillon.texte !== null;
  const verbe = estTexte ? 'a compris' : 'a dessiné';
  let auteur = indexMaillon === 0 ? `Tout commence avec ${proprietaire}` : `${maillon.auteur} ${verbe}`;
  if (maillon.absent) auteur = `${maillon.auteur} n'a rien rendu`;
  filmTd.auteur.textContent = auteur;
  filmTd.bulle.hidden = !estTexte;
  filmTd.cadre.hidden = estTexte;
  if (estTexte) filmTd.bulle.textContent = `« ${maillon.texte} »`;
  const cle = `${salle.numeroPartie}:${indexChaine}:${indexMaillon}`;
  const nouveau = nouvelleEtape || filmTd.auteur.dataset.cle !== cle;
  filmTd.auteur.dataset.cle = cle;
  if (!nouveau) return;
  sonner(indexMaillon === 0 ? 'etape' : 'revelation');
  for (const element of [filmTd.bulle, filmTd.cadre]) {
    element.style.animation = 'none';
    void element.offsetWidth;
    element.style.animation = '';
  }
  afficherDessinsTd(salle, true);
}

function afficherVoteTd(salle, nouvelleEtape) {
  const { indexChaine, total, ontRepondu } = salle.etatMode;
  suivreChaineTd(salle);
  afficherReponses(voteTd, salle, nouvelleEtape, `Chaîne ${indexChaine + 1}/${total}`, ontRepondu);
  afficherDessinsTd(salle, nouvelleEtape);
}

function afficherBilanTd(salle, nouvelleEtape) {
  const { intacte, classement } = salle.etatMode;
  suivreChaineTd(salle);
  if (nouvelleEtape) sonner(intacte ? 'victoire' : 'etape');
  bilanTd.titre.textContent = intacte ? 'Message bien arrivé. +500 pour toute la chaîne !' : 'Message perdu. Comme prévu.';
  afficherDessinsTd(salle, nouvelleEtape);
  bilanTd.classement.replaceChildren(...classement.slice(0, 10).map((ligne) => {
    const element = creer('li', 'etiquette', '', pastille(ligne.couleur), creer('span', 'pseudo', ligne.pseudo), creer('strong', '', ligne.points ? `+${ligne.points}` : String(ligne.score)));
    element.classList.toggle('td-gagne', ligne.points > 0);
    return element;
  }));
}

modesTv['telephone-dessine'] = {
  ecriture: afficherAttenteTd(ecritureTd, (numero) => (numero === 1 ? 'Écrivez une phrase à dessiner' : 'Que voyez-vous ?'), 'Tout le monde écrit en même temps, sur son téléphone.'),
  dessin: afficherAttenteTd(dessinTd, () => 'À vos crayons !', 'Personne n\'attend un chef-d\'œuvre. Vraiment personne.'),
  film: afficherFilmTd,
  vote: afficherVoteTd,
  bilan: afficherBilanTd,
};
