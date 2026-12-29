// Écrans de Vrai ou faux éclair sur la TV.

const questionVf = ajouterEcran('vrai-faux-question', `${HAUT_TV}<h1 class="jr-affirmation" data-champ="texte"></h1>
  <div class="vf-choix"><span class="vf-vrai">Vrai</span><span class="vf-faux">Faux</span></div>${ETIQUETTES_TV}`);
const revelationVf = ajouterEcran('vrai-faux-revelation', REVELATION_TV);

function serieVf(salle) {
  const { series } = salle.etatMode;
  const [meilleur, longueur] = Object.entries(series).sort(([, a], [, b]) => b - a)[0] ?? [];
  if (!longueur || longueur < 3) return 'Personne n\'est en feu. Même pas tiède.';
  return `${joueurDeSalle(salle, meilleur)?.pseudo} : ${longueur} de suite, points ×${longueur >= 5 ? 3 : 2}`;
}

modesTv['vrai-faux'] = {
  question(salle, nouvelleEtape) {
    const { numero, total, texte: affirmation, ontRepondu } = salle.etatMode;
    afficherReponses(questionVf, salle, nouvelleEtape, `${numero}/${total}`, ontRepondu);
    questionVf.texte.textContent = affirmation;
  },
  revelation(salle, nouvelleEtape) {
    const { numero, total, texte: affirmation, vrai, explication, justes, ontVrai, ontFaux } = salle.etatMode;
    if (nouvelleEtape) sonner(justes.length ? 'revelation' : 'rate');
    afficherRevelation(revelationVf, salle, `${numero}/${total}`, affirmation, [
      creer('p', `vf-tampon ${vrai ? 'vf-vrai' : 'vf-faux'}`, vrai ? 'Vrai' : 'Faux'),
      creer('p', 'jr-detail', explication),
      creer('p', 'vf-camp', 'Vrai ', pastillesDe(salle, ontVrai)),
      creer('p', 'vf-camp', 'Faux ', pastillesDe(salle, ontFaux)),
      creer('p', 'jr-discret', serieVf(salle)),
    ]);
  },
};
