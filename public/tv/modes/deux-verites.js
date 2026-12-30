// Écrans de Deux vérités, un mensonge sur la TV.

const ecritureDv = ajouterEcran('deux-verites-ecriture', `${HAUT_TV}<h1 class="question rebond">Trois phrases sur vous. Une seule est fausse.</h1>
  <p class="attente">Un exploit, une honte, un détail. Le mensonge doit passer inaperçu.</p>${ETIQUETTES_TV}`);
const voteDv = ajouterEcran('deux-verites-vote', `${HAUT_TV}<h1 class="jr-titre centre" data-champ="titre"></h1><div class="dv-phrases" data-champ="phrases"></div>${ETIQUETTES_TV}`);
const revelationDv = ajouterEcran('deux-verites-revelation', REVELATION_TV);

const phraseDv = (texteDePhrase, index) => creer('p', 'dv-phrase', '', creer('b', '', 'ABC'[index]), creer('span', '', texteDePhrase));

modesTv['deux-verites'] = {
  ecriture(salle, nouvelleEtape) {
    afficherReponses(ecritureDv, salle, nouvelleEtape, 'À vos aveux', salle.etatMode.ontRepondu);
  },
  vote(salle, nouvelleEtape) {
    const { passage, total, auteur, phrases, ontRepondu } = salle.etatMode;
    afficherReponses(voteDv, salle, nouvelleEtape, `${passage}/${total}`, ontRepondu, salle.joueurs.filter((joueur) => joueur.pseudo !== auteur));
    voteDv.titre.textContent = `Quel est le mensonge de ${auteur} ?`;
    // Une phrase longue tient sur une ligne, en plus petit : la place des réponses est comptée.
    voteDv.phrases.classList.toggle('longues', Math.max(...phrases.map((phrase) => phrase.length)) > 55);
    if (nouvelleEtape) voteDv.phrases.replaceChildren(...phrases.map(phraseDv));
  },
  revelation(salle, nouvelleEtape) {
    const { passage, total, auteur, phrases, mensonge, votants } = salle.etatMode;
    if (!nouvelleEtape) return;
    sonner(votants[mensonge].length ? 'revelation' : 'victoire');
    const titre = votants[mensonge].length ? `${auteur} mentait` : `${auteur} vous a tous eus`;
    afficherRevelation(revelationDv, salle, `${passage}/${total}`, titre, phrases.map((phrase, index) => {
      const ligne = phraseDv(phrase, index);
      ligne.classList.add(index === mensonge ? 'mensonge' : 'verite');
      ligne.append(pastillesDe(salle, votants[index]));
      return ligne;
    }));
  },
};
