// Écrans de Dessine et devine sur la TV. Les traits arrivent en direct (événement « direct »),
// à part de salle:etat ; après un rechargement, la TV redemande tout le dessin.

const choixDs = ajouterEcran('dessin-choix', `${HAUT_TV}
  <div class="ds-attente"><div class="ds-artiste" data-champ="artiste"></div><h1 data-champ="texte"></h1>
  <p class="attente">Trois mots au choix. Personne ne regarde son téléphone.</p></div>`);

const enCoursDs = ajouterEcran('dessin-dessin', `<div class="tv-haut">
    <p class="numero" data-champ="numero"></p><p class="ds-masque" data-champ="masque"></p><p class="chrono" data-champ="chrono"></p></div>
  <div class="ds-corps"><div class="ds-cadre"><canvas data-champ="feuille"></canvas></div>
  <div class="ds-cote"><p class="ds-lettres" data-champ="lettres"></p><ul class="ds-propositions" data-champ="propositions"></ul></div></div>`);

const revelationDs = ajouterEcran('dessin-revelation', `<div class="tv-haut"><p class="numero" data-champ="numero"></p><h1 class="ds-reponse" data-champ="mot"></h1></div>
  <div class="ds-corps"><div class="ds-cadre petit"><canvas data-champ="feuille"></canvas></div>
  <ol class="classement classement-colonne ds-classement" data-champ="classement"></ol></div>`);

const feuilleDs = new Feuille(enCoursDs.feuille);
const feuilleFinaleDs = new Feuille(revelationDs.feuille);
let cleDessinDs = null;

socket.on('direct', ({ cle, tout, operations }) => {
  if (tout) {
    cleDessinDs = cle;
    feuilleDs.charger(tout);
    feuilleFinaleDs.charger(tout);
  } else if (cle === cleDessinDs && operations) for (const operation of operations) feuilleDs.appliquer(operation);
});

// Le bon dessin est-il à l'écran ? Sinon (nouveau tour, rechargement), on le demande.
function suivreDessinDs(salle) {
  const cle = salle.etatMode.numero - 1;
  if (cleDessinDs === cle) return;
  feuilleDs.charger([]);
  socket.emit('direct', { demander: true });
}

const artisteDs = (salle) => salle.joueurs.find((joueur) => joueur.id === salle.etatMode.dessinateur);

// « 4 + 6 lettres » : la longueur de chaque mot.
function texteLettres(masque) {
  const longueurs = masque.split(/[^\p{L}\d_]+/u).filter(Boolean).map((mot) => mot.length);
  return `${longueurs.join(' + ')} lettre${longueurs.length > 1 || longueurs[0] > 1 ? 's' : ''}`;
}

// Un mot à deviner, case par case, sans jamais couper un mot en deux lignes.
function casesDuMot(masque) {
  return masque.split(' ').map((mot) => {
    const groupe = creer('span', 'ds-mot');
    groupe.append(...[...mot].map((signe) => creer('span', signe === '_' ? 'ds-case' : 'ds-case donnee', signe === '_' ? '' : signe)));
    return groupe;
  });
}

function afficherChoixDs(salle, nouvelleEtape) {
  const { numero, total, tempsRestantMs } = salle.etatMode;
  const artiste = artisteDs(salle);
  cleDessinDs = null;
  remplirHaut(choixDs, `Dessin ${numero}/${total}`, tempsRestantMs, nouvelleEtape);
  if (!nouvelleEtape) return;
  sonner('etape');
  choixDs.artiste.innerHTML = animalSvg(artiste.couleur, 'ravi');
  choixDs.texte.textContent = `${artiste.pseudo} prend le crayon`;
}

function afficherDessinDs(salle, nouvelleEtape) {
  const { numero, total, masque, propositions, trouves, tempsRestantMs } = salle.etatMode;
  enCoursDs.numero.textContent = `${artisteDs(salle).pseudo} · ${numero}/${total}`;
  if (enCoursDs.masque.dataset.texte !== masque) {
    enCoursDs.masque.dataset.texte = masque;
    enCoursDs.masque.classList.toggle('long', masque.length > 16);
    enCoursDs.masque.replaceChildren(...casesDuMot(masque));
  }
  enCoursDs.lettres.textContent = texteLettres(masque);
  lancerChrono(enCoursDs.chrono, tempsRestantMs);
  if (nouvelleEtape) sonner('lancement');
  else if (trouves.length > (afficherDessinDs.trouves ?? 0)) sonner('victoire');
  afficherDessinDs.trouves = trouves.length;
  enCoursDs.propositions.replaceChildren(...propositions.map(({ joueurId, texte: propose, trouve }) => {
    const joueur = salle.joueurs.find((autre) => autre.id === joueurId);
    const ligne = creer('li', trouve ? 'trouve' : '');
    ligne.append(pastille(joueur.couleur), texte('ds-texte', trouve ? `${joueur.pseudo} a trouvé !` : propose));
    return ligne;
  }));
  suivreDessinDs(salle);
}

function afficherRevelationDs(salle, nouvelleEtape) {
  const { numero, total, mot, trouves, classement } = salle.etatMode;
  if (nouvelleEtape) {
    sonner(trouves.length ? 'revelation' : 'rate');
    feuilleFinaleDs.charger(feuilleDs.operations);
  }
  suivreDessinDs(salle);
  revelationDs.numero.textContent = `Dessin ${numero}/${total}`;
  revelationDs.mot.textContent = trouves.length ? `C'était : ${mot}` : `Personne. C'était : ${mot}`;
  revelationDs.classement.replaceChildren(...classement.map((ligne) => ligneClassement(ligne, true)));
}

modesTv.dessin = { choix: afficherChoixDs, dessin: afficherDessinDs, revelation: afficherRevelationDs };
