// Écrans du Rébus d'emojis sur le téléphone.

const devinerRb = ajouterEcran('rebus-deviner', `<p class="discret" data-champ="categorie"></p><p class="rb-emojis" data-champ="emojis"></p>
  <p class="rb-indice" data-champ="indice"></p><p class="rb-dernier" data-champ="dernier" role="status"></p>${formulaireTexte(60, 'Essayer')}`);
const trouveRb = ecranPatience('rebus-trouve');
const resultatRb = ecranResultat('rebus-resultat');

devinerRb.formulaire.addEventListener('submit', (evenement) => {
  evenement.preventDefault();
  const texte = devinerRb.saisie.value.trim();
  if (texte) socket.emit('joueur:repondre', { texte });
});

let essaisRb = '';

// Un essai raté vide le champ, sans toucher à ce qui est en train de s'écrire quand un autre
// joueur répond.
function suivreEssaisRb({ numero, emojis, dernier }) {
  viderSiNouveau(devinerRb.saisie, `${numero}:${emojis}`);
  const cle = `${numero}:${dernier?.nombre ?? 0}`;
  if (cle === essaisRb) return;
  essaisRb = cle;
  if (!dernier) return;
  if (devinerRb.saisie.value.trim() === dernier.texte) devinerRb.saisie.value = '';
  vibrer(dernier.presque ? [30, 40, 30] : 60);
}

modesJoueur.rebus = {
  remplirReglages({ valeurs, options }) {
    document.getElementById('rb-choix-categories').replaceChildren(...boutonsACocher(options.categories, valeurs.categories, 'categories'));
  },
  deviner(vue) {
    devinerRb.categorie.textContent = vue.categorie;
    devinerRb.emojis.textContent = vue.emojis;
    devinerRb.indice.textContent = vue.indice ?? '';
    suivreEssaisRb(vue);
    devinerRb.dernier.classList.toggle('presque', Boolean(vue.dernier?.presque));
    if (!vue.dernier) devinerRb.dernier.textContent = 'Essaie autant que tu veux.';
    else devinerRb.dernier.textContent = vue.dernier.presque ? `« ${vue.dernier.texte} » : tu brûles !` : `« ${vue.dernier.texte} » : non.`;
  },
  trouve(vue) { trouveRb(vue, `Trouvé ! +${vue.points}`, `« ${vue.texte} ». Ne le crie pas.`); },
  resultat(vue) {
    resultatRb(vue, { titre: vue.trouve ? `Trouvé ! +${vue.points}` : 'Pas trouvé', juste: vue.trouve, detail: vue.reponse });
  },
};
