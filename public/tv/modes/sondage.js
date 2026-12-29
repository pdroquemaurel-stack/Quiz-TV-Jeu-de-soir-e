// Écrans du Sondage sur la TV.

const questionSo = ajouterEcran('sondage-question', `${HAUT_TV}<h1 class="question rebond" data-champ="texte"></h1>
  <div class="so-tableau" data-champ="tableau"></div>${ETIQUETTES_TV}`);
const revelationSo = ajouterEcran('sondage-revelation', REVELATION_TV);

modesTv.sondage = {
  question(salle, nouvelleEtape) {
    const { numero, total, texte: question, nombre, ontRepondu } = salle.etatMode;
    afficherReponses(questionSo, salle, nouvelleEtape, `Question ${numero}/${total}`, ontRepondu);
    questionSo.texte.textContent = question;
    if (nouvelleEtape) questionSo.tableau.replaceChildren(...Array.from({ length: nombre }, (_, i) => creer('span', 'so-case', String(i + 1))));
  },
  // La moins donnée d'abord, la première en dernier.
  revelation(salle, nouvelleEtape) {
    const { numero, total, texte: question, reponses } = salle.etatMode;
    if (!nouvelleEtape) return;
    sonner('revelation');
    const lignes = reponses.map(({ reponse, points, trouvePar }, place) => {
      const ligne = creer('p', `so-ligne${trouvePar.length ? ' trouvee' : ''}`, '', creer('b', '', String(place + 1)), creer('span', 'so-texte', reponse), pastillesDe(salle, trouvePar), creer('strong', '', String(points)));
      ligne.style.animationDelay = `${(reponses.length - 1 - place) * 700}ms`;
      return ligne;
    });
    afficherRevelation(revelationSo, salle, `${numero}/${total}`, question, lignes);
  },
};
