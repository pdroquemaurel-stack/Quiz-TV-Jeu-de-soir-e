// Écrans de Deux vérités, un mensonge sur le téléphone.

const EXEMPLES_DV = ['J\'ai déjà mangé un insecte', 'J\'ai raté mon permis trois fois', 'J\'ai rencontré une célébrité'];
const ecrireDv = ajouterEcran('deux-verites-ecrire', `<p class="gros-texte">Deux vérités, un mensonge</p><p class="discret">Écris trois phrases sur toi, puis touche « Faux » devant le mensonge.</p>
  <form class="ds-form jr-champs" data-champ="formulaire">${EXEMPLES_DV.map((exemple, i) => `<div class="dv-ligne"><input class="champ-mot" maxlength="80" autocomplete="off" enterkeyhint="next" aria-label="Phrase ${i + 1}" placeholder="${exemple}"><button type="button" data-mensonge="${i}">Faux</button></div>`).join('')}
  <p class="dv-erreur" data-champ="erreur"></p><button class="bouton">Valider</button></form>`);
const voterDv = ajouterEcran('deux-verites-voter', '<p class="gros-texte" data-champ="titre"></p><div class="ds-mots" data-champ="phrases"></div>');
const patienterDv = ecranPatience('deux-verites-patienter');
const blufferDv = ecranPatience('deux-verites-bluffer');
const resultatDv = ecranResultat('deux-verites-resultat');

const champsDv = [...ecrireDv.formulaire.querySelectorAll('input')];
const boutonsDv = [...ecrireDv.formulaire.querySelectorAll('[data-mensonge]')];
let mensongeDv = null;

function choisirMensongeDv(index) {
  mensongeDv = index;
  boutonsDv.forEach((bouton, i) => bouton.classList.toggle('choisi', i === index));
}

boutonsDv.forEach((bouton, i) => bouton.addEventListener('click', () => choisirMensongeDv(i)));
ecrireDv.formulaire.addEventListener('submit', (evenement) => {
  evenement.preventDefault();
  const phrases = champsDv.map((champ) => champ.value.trim());
  const manque = phrases.some((phrase) => !phrase);
  ecrireDv.erreur.textContent = manque ? 'Il faut trois phrases.' : mensongeDv === null ? 'Laquelle est fausse ?' : '';
  if (!manque && mensongeDv !== null) socket.emit('joueur:repondre', { phrases, mensonge: mensongeDv });
});

modesJoueur['deux-verites'] = {
  ecrire(vue) {
    if (champsDv[0].dataset.cle !== String(vue.serie)) choisirMensongeDv(null);
    for (const champ of champsDv) viderSiNouveau(champ, String(vue.serie));
  },
  voter(vue) {
    voterDv.titre.textContent = `Où ment ${vue.auteur} ?`;
    voterDv.phrases.replaceChildren(...vue.phrases.map((phrase, index) => {
      const bouton = creer('button', 'bouton secondaire td-idee', phrase);
      bouton.addEventListener('click', () => {
        marquerAppui(bouton);
        socket.emit('joueur:repondre', { vote: index });
      });
      return bouton;
    }));
  },
  patienter(vue) { patienterDv(vue, 'C\'est noté.', 'On attend les autres.'); },
  bluffer(vue) { blufferDv(vue, 'C\'est toi qu\'on juge', 'Reste impassible. Surtout au moment du mensonge.'); },
  resultat(vue) {
    // Une nouvelle partie repart d'une page blanche.
    champsDv.forEach((champ) => { champ.dataset.cle = ''; });
    let titre = vue.points ? `Démasqué ! +${vue.points}` : 'Tu y as cru';
    if (vue.estAuteur) titre = vue.points ? `Bien menti. +${vue.points}` : 'Personne n\'y a cru';
    resultatDv(vue, { titre, juste: vue.points > 0, detail: `Le mensonge : « ${vue.phrases[vue.mensonge]} »` });
  },
};
