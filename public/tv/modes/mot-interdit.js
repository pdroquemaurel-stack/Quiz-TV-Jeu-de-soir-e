// Écrans du Mot interdit sur la TV. Elle ne montre un mot qu'une fois joué.

const preparationMi = ajouterEcran('mot-interdit-preparation', `${HAUT_TV}<div class="ds-attente"><div class="ds-artiste" data-champ="animal"></div>
  <h1 data-champ="texte"></h1><p class="attente" data-champ="detail"></p></div>`);
const paroleMi = ajouterEcran('mot-interdit-parole', `${HAUT_TV}<div class="mi-corps"><div class="mi-scene"><div class="ds-artiste" data-champ="animal"></div>
  <h1 class="jr-titre" data-champ="texte"></h1><p class="attente" data-champ="detail"></p></div><ul class="mi-mots" data-champ="mots"></ul></div>`);
const bilanMi = ajouterEcran('mot-interdit-bilan', REVELATION_TV);

function ligneMi(salle, { mot, trouvePar, interdit }) {
  const joueur = trouvePar && joueurDeSalle(salle, trouvePar);
  const issue = interdit ? 'interdit !' : 'passé';
  return creer('li', `mi-mot ${joueur ? 'trouve' : 'rate'}`, '', creer('span', 'so-texte', mot), joueur ? pastille(joueur.couleur) : creer('small', '', issue));
}

const detailMi = (salle, censeur) => (censeur ? `${joueurDeSalle(salle, censeur).pseudo} surveille les mots interdits.` : 'Tout le monde devine, à voix haute.');

modesTv['mot-interdit'] = {
  preparation(salle, nouvelleEtape) {
    const { numero, total, orateur, censeur, tempsRestantMs } = salle.etatMode;
    remplirHaut(preparationMi, `Tour ${numero}/${total}`, tempsRestantMs, nouvelleEtape);
    if (!nouvelleEtape) return;
    sonner('etape');
    const joueur = joueurDeSalle(salle, orateur);
    preparationMi.animal.innerHTML = animalSvg(joueur.couleur, 'ravi');
    preparationMi.texte.textContent = `${joueur.pseudo} prend la parole`;
    preparationMi.detail.textContent = detailMi(salle, censeur);
  },
  parole(salle, nouvelleEtape) {
    const { numero, total, orateur, censeur, faites, trouves, tempsRestantMs } = salle.etatMode;
    remplirHaut(paroleMi, `Tour ${numero}/${total}`, tempsRestantMs, nouvelleEtape);
    const nouvelles = faites.length - (nouvelleEtape ? faites.length : Number(paroleMi.mots.dataset.nombre ?? 0));
    if (nouvelleEtape) sonner('lancement');
    else if (nouvelles > 0) sonner(faites.at(-1).trouvePar ? 'victoire' : 'rate');
    paroleMi.mots.dataset.nombre = faites.length;
    const joueur = joueurDeSalle(salle, orateur);
    if (nouvelleEtape) paroleMi.animal.innerHTML = animalSvg(joueur.couleur, 'neutre');
    paroleMi.texte.textContent = `${joueur.pseudo} : ${trouves} trouvé${trouves > 1 ? 's' : ''}`;
    paroleMi.detail.textContent = detailMi(salle, censeur);
    paroleMi.mots.replaceChildren(...faites.slice(-7).map((carte) => ligneMi(salle, carte)));
  },
  bilan(salle, nouvelleEtape) {
    const { numero, total, orateur, faites, trouves } = salle.etatMode;
    if (nouvelleEtape) sonner('etape');
    const liste = creer('ul', 'mi-mots', '', ...faites.slice(-9).map((carte) => ligneMi(salle, carte)));
    afficherRevelation(bilanMi, salle, `Tour ${numero}/${total}`, `${joueurDeSalle(salle, orateur).pseudo} : ${trouves} mot${trouves > 1 ? 's' : ''} trouvé${trouves > 1 ? 's' : ''}`, [liste]);
  },
};
