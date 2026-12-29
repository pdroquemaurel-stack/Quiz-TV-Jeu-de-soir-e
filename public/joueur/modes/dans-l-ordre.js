// Écrans de Dans l'ordre sur le téléphone : on touche les éléments du premier au dernier.

const repondreDo = ajouterEcran('dans-l-ordre-repondre', `<p class="gros-texte" data-champ="texte"></p><p class="discret">Touche-les dans l'ordre. Retouche pour annuler.</p>
  <div class="ds-mots" data-champ="elements"></div><button class="bouton en-bas" data-champ="valider">Valider</button>`);
const envoyeDo = ecranPatience('dans-l-ordre-envoye');
const resultatDo = ecranResultat('dans-l-ordre-resultat');

let ordreDo = [];

function dessinerOrdreDo() {
  [...repondreDo.elements.children].forEach((bouton, position) => {
    const place = ordreDo.indexOf(position);
    bouton.classList.toggle('range', place >= 0);
    bouton.querySelector('b').textContent = place >= 0 ? place + 1 : '';
  });
  repondreDo.valider.disabled = ordreDo.length !== repondreDo.elements.children.length;
}

repondreDo.valider.addEventListener('click', () => {
  marquerAppui(repondreDo.valider);
  socket.emit('joueur:repondre', { ordre: ordreDo });
});

modesJoueur['dans-l-ordre'] = {
  repondre(vue) {
    repondreDo.texte.textContent = vue.texte;
    const cle = `${vue.numero}:${vue.elements.join()}`;
    if (repondreDo.elements.dataset.cle === cle) return;
    repondreDo.elements.dataset.cle = cle;
    ordreDo = [];
    repondreDo.elements.replaceChildren(...vue.elements.map((nom, position) => {
      const bouton = creer('button', 'bouton secondaire do-bouton', '', creer('b'), creer('span', '', nom));
      bouton.addEventListener('click', () => {
        vibrer(15);
        ordreDo = ordreDo.includes(position) ? ordreDo.filter((autre) => autre !== position) : [...ordreDo, position];
        dessinerOrdreDo();
      });
      return bouton;
    }));
    dessinerOrdreDo();
  },
  envoye(vue) {
    repondreDo.elements.dataset.cle = '';
    envoyeDo(vue, 'Rangé.', 'Dans quel ordre, on verra.');
  },
  resultat(vue) {
    repondreDo.elements.dataset.cle = '';
    const bien = `${vue.bienPlaces} bien placé${vue.bienPlaces > 1 ? 's' : ''} sur 4`;
    resultatDo(vue, { titre: vue.points ? `+${vue.points}` : 'Tout de travers', juste: vue.points > 0, detail: bien });
  },
};
