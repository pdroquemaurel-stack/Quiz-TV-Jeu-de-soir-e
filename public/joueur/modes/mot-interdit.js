// Écrans du Mot interdit sur le téléphone : l'orateur, le censeur, et ceux qui devinent.

const CARTE_MI = '<div class="mi-carte"><strong data-champ="mot"></strong><ul data-champ="interdits"></ul></div>';
const preparationMi = ajouterEcran('mot-interdit-preparation', '<p class="gros-texte" data-champ="texte"></p><p class="discret" data-champ="detail"></p><button class="bouton en-bas" data-champ="commencer">Je suis prêt</button>');
const parlerMi = ajouterEcran('mot-interdit-parler', `${CARTE_MI}<p class="discret">Qui a trouvé ?</p><div class="mi-joueurs" data-champ="joueurs"></div>
  <button class="bouton secondaire en-bas" data-champ="passer">Passer</button>`);
const censurerMi = ajouterEcran('mot-interdit-censurer', `${CARTE_MI}<p class="discret" data-champ="qui"></p><button class="bouton danger mi-buzz" data-champ="interdit">Mot interdit !</button>`);
const devinerMi = ecranPatience('mot-interdit-deviner');
const resultatMi = ecranResultat('mot-interdit-resultat');

let carteMi = 0;
const repondreMi = (contenu) => socket.emit('joueur:repondre', { ...contenu, carte: carteMi });

function remplirCarteMi(champ, vue) {
  carteMi = vue.carte;
  champ.mot.textContent = vue.mot;
  champ.interdits.replaceChildren(...vue.interdits.map((mot) => creer('li', '', mot)));
}

preparationMi.commencer.addEventListener('click', () => socket.emit('joueur:repondre', { commencer: true }));
parlerMi.passer.addEventListener('click', () => repondreMi({ passer: true }));
censurerMi.interdit.addEventListener('click', () => {
  vibrer(80);
  repondreMi({ interdit: true });
});

const ANNONCES_MI = {
  parler: () => ['À toi de parler', 'Fais deviner le mot sans dire les trois autres. Ni gestes, ni traductions.'],
  censurer: (vue) => ['Tu es le censeur', `Si ${vue.orateur} dit un mot interdit, buzze. Sans pitié.`],
  deviner: (vue) => [`${vue.orateur} va parler`, 'Crie tes réponses. Fort, si possible juste.'],
};

modesJoueur['mot-interdit'] = {
  preparation(vue) {
    const [texte, detail] = ANNONCES_MI[vue.role](vue);
    preparationMi.texte.textContent = texte;
    preparationMi.detail.textContent = detail;
    preparationMi.commencer.hidden = vue.role !== 'parler';
  },
  parler(vue) {
    remplirCarteMi(parlerMi, vue);
    parlerMi.joueurs.replaceChildren(...vue.devineurs.map(({ id, pseudo, couleur }) => {
      const bouton = creer('button', 'mi-joueur');
      bouton.innerHTML = animalSvg(couleur, 'neutre');
      bouton.append(creer('span', '', pseudo));
      bouton.addEventListener('click', () => {
        vibrer(30);
        repondreMi({ trouvePar: id });
      });
      return bouton;
    }));
  },
  censurer(vue) {
    remplirCarteMi(censurerMi, vue);
    censurerMi.qui.textContent = `${vue.orateur} n'a pas le droit de dire ces mots.`;
  },
  deviner(vue) { devinerMi(vue, `Écoute ${vue.orateur}`, 'Et crie ta réponse.'); },
  resultat(vue) {
    const titre = vue.points ? `+${vue.points}` : 'Rien ce tour-ci';
    resultatMi(vue, { titre, juste: vue.points > 0, detail: vue.role === 'censurer' ? 'La censure ne paie pas.' : `${vue.trouves} trouvé${vue.trouves > 1 ? 's' : ''} pendant le tour` });
  },
};
