// Écrans du Rébus d'emojis sur la TV.

const questionRb = ajouterEcran('rebus-question', `${HAUT_TV}<h1 class="jr-titre centre" data-champ="categorie"></h1>
  <p class="rb-emojis" data-champ="emojis"></p><p class="rb-indice" data-champ="indice"></p><p class="jr-discret rb-essais" data-champ="essais"></p>${ETIQUETTES_TV}`);
const revelationRb = ajouterEcran('rebus-revelation', REVELATION_TV);

// Un emoji par bloc : chacun rebondit à son tour.
const decouperRb = (texte) => (window.Intl?.Segmenter ? [...new Intl.Segmenter('fr', { granularity: 'grapheme' }).segment(texte)].map(({ segment }) => segment) : [texte]);

function emojisRb(texte) {
  return decouperRb(texte).map((emoji, i) => {
    const bloc = creer('i', '', emoji);
    bloc.style.animationDelay = `${i * 180}ms`;
    return bloc;
  });
}

let indiceRb = null;

modesTv.rebus = {
  question(salle, nouvelleEtape) {
    const { numero, total, emojis, categorie, indice, ontRepondu, essais } = salle.etatMode;
    if (!nouvelleEtape && indice !== indiceRb) sonner('etape');
    indiceRb = indice;
    afficherReponses(questionRb, salle, nouvelleEtape, `Rébus ${numero}/${total}`, ontRepondu);
    questionRb.categorie.textContent = categorie;
    questionRb.indice.textContent = indice ?? '';
    questionRb.essais.textContent = essais > 0 ? `${essais} ${essais > 1 ? 'essais ratés' : 'essai raté'}. On ne dira pas lesquels. Pas encore.` : '';
    if (nouvelleEtape) questionRb.emojis.replaceChildren(...emojisRb(emojis));
  },
  revelation(salle, nouvelleEtape) {
    const { numero, total, emojis, categorie, reponse, ontRepondu, perles } = salle.etatMode;
    if (!nouvelleEtape) return;
    sonner(ontRepondu.length ? 'revelation' : 'rate');
    afficherRevelation(revelationRb, salle, `Rébus ${numero}/${total}`, categorie, [
      creer('p', 'rb-emojis petits', '', ...emojisRb(emojis)),
      creer('p', 'rb-reponse', reponse),
      ontRepondu.length ? creer('p', 'jr-detail', 'Trouvé par ', pastillesDe(salle, ontRepondu)) : creer('p', 'jr-detail', 'Personne. Les emojis sont vexés.'),
      ...perles.slice(0, 3).map(({ joueurId, texte }) => creer('p', 'rb-perle', '', pastille(joueurDeSalle(salle, joueurId).couleur), creer('span', '', `« ${texte} »`))),
    ]);
  },
};
