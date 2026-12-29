// Écrans du téléphone dessiné, côté téléphone.

const ecrireTd = ajouterEcran('telephone-dessine-ecrire', `<p class="gros-texte">Écris une phrase à faire dessiner</p>
  <p class="discret">Pas d'idée ? Touche une proposition.</p><div class="ds-mots" data-champ="idees"></div>${formulaireTexte(70, 'Valider')}`);
const dessinerTd = ajouterEcran('telephone-dessine-dessiner', `<p class="ds-consigne">Dessine : <strong data-champ="texte"></strong></p><div data-champ="planche"></div>
  <button class="bouton" data-champ="fini">J'ai fini</button>`, 'ecran-dessin');
const devinerTd = ajouterEcran('telephone-dessine-deviner', `<p class="gros-texte">Qu'est-ce que c'est ?</p><canvas class="feuille-tel" data-champ="feuille"></canvas>${formulaireTexte(70, 'Valider')}`);
const voterTd = ajouterEcran('telephone-dessine-voter', '<p class="gros-texte">Ton moment préféré ?</p><div class="ds-mots" data-champ="choix"></div>');
const patienterTd = ecranPatience('telephone-dessine-patienter');
const regarderTd = ecranPatience('telephone-dessine-regarder', { suivant: true });
const bilanTd = ecranResultat('telephone-dessine-bilan');

const plancheTd = new PlancheADessin(dessinerTd.planche, (operations) => socket.emit('direct', { operations }));
const feuilleRecueTd = new Feuille(devinerTd.feuille);
let feuilleDemandeeTd = null;

for (const ecran of [ecrireTd, devinerTd]) {
  ecran.formulaire.addEventListener('submit', (evenement) => {
    evenement.preventDefault();
    const texte = ecran.saisie.value.trim();
    if (!texte) return;
    vibrer(20);
    socket.emit('joueur:repondre', { texte });
  });
}
dessinerTd.fini.addEventListener('click', () => {
  plancheTd.vider();
  marquerAppui(dessinerTd.fini);
  socket.emit('joueur:repondre', { fini: true });
});

socket.on('direct', ({ cle, tout }) => {
  if (!tout || feuilleDemandeeTd === null || cle !== feuilleDemandeeTd - 1) return;
  if (cle % 2 === 1) plancheTd.charger(tout);
  else feuilleRecueTd.charger(tout);
});

// La feuille d'une étape (la sienne ou celle à deviner) est demandée une fois, à l'arrivée.
function demanderFeuilleTd(numero, vider) {
  if (feuilleDemandeeTd === numero) return;
  feuilleDemandeeTd = numero;
  vider();
  socket.emit('direct', { demander: true });
}

modesJoueur['telephone-dessine'] = {
  ecrire(vue) {
    feuilleDemandeeTd = null;
    const cle = vue.idees.join();
    viderSiNouveau(ecrireTd.saisie, cle);
    if (ecrireTd.idees.dataset.cle === cle) return;
    ecrireTd.idees.dataset.cle = cle;
    ecrireTd.idees.replaceChildren(...vue.idees.map((idee) => {
      const bouton = creer('button', 'bouton secondaire td-idee', idee);
      bouton.addEventListener('click', () => { ecrireTd.saisie.value = idee; });
      return bouton;
    }));
  },
  dessiner(vue) {
    dessinerTd.texte.textContent = vue.texte;
    demanderFeuilleTd(vue.numero, () => plancheTd.charger([]));
  },
  deviner(vue) {
    viderSiNouveau(devinerTd.saisie, `${vue.numero}`);
    demanderFeuilleTd(vue.numero, () => feuilleRecueTd.charger([]));
  },
  voter(vue) {
    voterTd.choix.replaceChildren(...vue.candidats.map(({ index, auteur, texte }) => {
      const bouton = creer('button', 'bouton secondaire td-idee', texte ? `« ${texte} »` : 'Le dessin', creer('small', '', texte ? `écrit par ${auteur}` : `de ${auteur}`));
      bouton.addEventListener('click', () => {
        marquerAppui(bouton);
        socket.emit('joueur:repondre', { vote: index });
      });
      return bouton;
    }));
  },
  patienter(vue) {
    feuilleDemandeeTd = null;
    patienterTd(vue, 'C\'est noté.', 'On attend les autres. Certains s\'appliquent, c\'est touchant.');
  },
  regarder(vue) {
    feuilleDemandeeTd = null;
    regarderTd(vue, 'Regarde la TV', 'Les responsables seront nommés.');
  },
  bilan(vue) {
    bilanTd(vue, vue.points ? { titre: `+${vue.points}`, juste: true, detail: 'On t\'a remarqué.' } : { titre: 'Rien pour toi', detail: 'Le public n\'était pas prêt.' });
  },
};
