// Écrans de Dans l'ordre sur la TV.

const questionDo = ajouterEcran('dans-l-ordre-question', `${HAUT_TV}<h1 class="question rebond" data-champ="texte"></h1>
  <div class="do-elements" data-champ="elements"></div>${ETIQUETTES_TV}`);
const revelationDo = ajouterEcran('dans-l-ordre-revelation', REVELATION_TV);

modesTv['dans-l-ordre'] = {
  question(salle, nouvelleEtape) {
    const { numero, total, texte: question, elements, ontRepondu } = salle.etatMode;
    afficherReponses(questionDo, salle, nouvelleEtape, `Question ${numero}/${total}`, ontRepondu);
    questionDo.texte.textContent = question;
    if (nouvelleEtape) questionDo.elements.replaceChildren(...elements.map((nom) => creer('span', 'do-element', nom)));
  },
  revelation(salle, nouvelleEtape) {
    const { numero, total, texte: question, solution } = salle.etatMode;
    if (!nouvelleEtape) return;
    sonner('revelation');
    afficherRevelation(revelationDo, salle, `${numero}/${total}`, question, solution.map(({ nom, valeur }, place) => {
      const ligne = creer('p', 'do-ligne', '', creer('b', '', String(place + 1)), creer('span', 'so-texte', nom), creer('strong', '', valeur));
      ligne.style.animationDelay = `${place * 600}ms`;
      return ligne;
    }));
  },
};
