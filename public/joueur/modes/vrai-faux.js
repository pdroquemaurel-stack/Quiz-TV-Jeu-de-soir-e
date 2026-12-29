// Écrans de Vrai ou faux éclair sur le téléphone.

const repondreVf = ajouterEcran('vrai-faux-repondre', `<p class="gros-texte" data-champ="texte"></p>
  <button class="bouton vf-bouton vrai" data-champ="vrai">Vrai</button><button class="bouton vf-bouton faux" data-champ="faux">Faux</button>`);
const envoyeVf = ecranPatience('vrai-faux-envoye');
const resultatVf = ecranResultat('vrai-faux-resultat');

for (const [champ, vrai] of [['vrai', true], ['faux', false]]) {
  repondreVf[champ].addEventListener('click', () => {
    marquerAppui(repondreVf[champ]);
    socket.emit('joueur:repondre', { vrai });
  });
}

modesJoueur['vrai-faux'] = {
  repondre(vue) { repondreVf.texte.textContent = vue.texte; },
  envoye(vue) { envoyeVf(vue, vue.reponse ? 'Vrai, donc.' : 'Faux, donc.', 'Trop tard pour changer d\'avis.'); },
  resultat(vue) {
    const serie = vue.serie >= 2 ? `${vue.serie} de suite${vue.serie >= 3 ? ` : ×${vue.serie >= 5 ? 3 : 2}` : ''}` : '';
    let titre = vue.juste ? `Exact ! +${vue.points}` : 'Raté';
    if (vue.reponse === null) titre = 'Trop lent';
    resultatVf(vue, { titre, juste: vue.juste, detail: vue.juste ? serie : `C'était ${vue.vrai ? 'vrai' : 'faux'}.` });
  },
};
