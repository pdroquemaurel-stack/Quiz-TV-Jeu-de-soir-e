// Écrans du Menteur sur le téléphone. Les dés de chacun ne sont que sur le sien.

const DES_MT = '<div class="mt-main" data-champ="des"></div>';
const jouerMt = ajouterEcran('menteur-jouer', `${DES_MT}<p class="discret" data-champ="enchere"></p>
  <div class="mt-valeurs" data-champ="valeurs"></div>
  <div class="mt-quantite"><button class="bouton secondaire" data-champ="moins" aria-label="Moins">−</button><strong data-champ="quantite"></strong><button class="bouton secondaire" data-champ="plus" aria-label="Plus">+</button></div>
  <button class="bouton en-bas" data-champ="valider"></button><button class="bouton danger en-bas" data-champ="menteur">Menteur !</button>`);
const attendreMt = ajouterEcran('menteur-attendre', `${DES_MT}<p class="gros-texte" data-champ="enchere"></p><p class="discret" data-champ="tour"></p>`);
const resultatMt = ecranResultat('menteur-resultat');

let vueMt = null;
let choixMt = { valeur: null, quantite: 0 };

const phraseEnchere = (enchere) => (enchere ? `${enchere.pseudo} annonce ${texteEnchere(enchere)}` : 'Aucune enchère. À vous de mentir.');

function dessinerChoixMt() {
  const { minimums, totalDes } = vueMt;
  const min = minimums[choixMt.valeur - 1];
  for (const bouton of jouerMt.valeurs.children) {
    const valeur = Number(bouton.dataset.valeur);
    bouton.disabled = minimums[valeur - 1] === null;
    bouton.classList.toggle('choisi', valeur === choixMt.valeur);
  }
  jouerMt.quantite.textContent = choixMt.valeur ? choixMt.quantite : '–';
  jouerMt.moins.disabled = !choixMt.valeur || choixMt.quantite <= min;
  jouerMt.plus.disabled = !choixMt.valeur || choixMt.quantite >= totalDes;
  jouerMt.valider.disabled = !choixMt.valeur;
  jouerMt.valider.textContent = choixMt.valeur ? `Annoncer ${texteEnchere(choixMt)}` : 'Impossible de monter';
}

jouerMt.valeurs.innerHTML = [1, 2, 3, 4, 5, 6].map((valeur) => `<button data-valeur="${valeur}" aria-label="Valeur ${valeur}">${deSvg(valeur)}</button>`).join('');
jouerMt.valeurs.addEventListener('click', (evenement) => {
  const valeur = Number(evenement.target.closest('button')?.dataset.valeur);
  if (!valeur || vueMt.minimums[valeur - 1] === null) return;
  // La quantité déjà choisie est gardée si elle reste permise.
  choixMt = { valeur, quantite: Math.max(choixMt.quantite, vueMt.minimums[valeur - 1]) };
  if (choixMt.valeur !== 1 && vueMt.enchere?.valeur === 1) choixMt.quantite = vueMt.minimums[valeur - 1];
  dessinerChoixMt();
});
for (const [bouton, pas] of [[jouerMt.moins, -1], [jouerMt.plus, 1]]) {
  bouton.addEventListener('click', () => {
    choixMt.quantite += pas;
    dessinerChoixMt();
  });
}
jouerMt.valider.addEventListener('click', () => {
  marquerAppui(jouerMt.valider);
  socket.emit('joueur:repondre', choixMt);
});
jouerMt.menteur.addEventListener('click', () => {
  marquerAppui(jouerMt.menteur);
  vibrer(60);
  socket.emit('joueur:repondre', { menteur: true });
});

const montrerDes = (champ, des) => { champ.des.innerHTML = des.map(deSvg).join(''); };

modesJoueur.menteur = {
  jouer(vue) {
    const nouveauTour = vueMt?.numero !== vue.numero || vueMt?.ecran !== 'jouer';
    vueMt = vue;
    montrerDes(jouerMt, vue.des);
    jouerMt.enchere.textContent = phraseEnchere(vue.enchere);
    jouerMt.menteur.hidden = !vue.peutContester;
    if (nouveauTour) {
      // Proposé d'emblée : la plus petite surenchère sur la même valeur, sinon la première permise.
      const possible = (valeur) => valeur && vue.minimums[valeur - 1] !== null;
      const valeur = [vue.enchere?.valeur, 2, 3, 4, 5, 6, 1].find(possible) ?? null;
      choixMt = { valeur, quantite: valeur ? vue.minimums[valeur - 1] : 0 };
    }
    dessinerChoixMt();
  },
  attendre(vue) {
    vueMt = vue;
    montrerDes(attendreMt, vue.des);
    attendreMt.enchere.textContent = phraseEnchere(vue.enchere);
    attendreMt.tour.textContent = `C'est à ${vue.tour}. ${vue.totalDes} dés sur la table.`;
  },
  resultat(vue) {
    vueMt = vue;
    const reste = vue.reste === 0 ? 'Plus un seul dé.' : `Il te reste ${vue.reste} dé${vue.reste > 1 ? 's' : ''}.`;
    let titre = `${vue.perdant} perd un dé`;
    if (vue.perdu) titre = 'Tu perds un dé';
    if (vue.gagne) titre = 'Bien joué !';
    resultatMt(vue, { titre: vue.points ? `${titre} +${vue.points}` : titre, juste: vue.gagne, neutre: !vue.gagne && !vue.perdu, detail: reste });
  },
};
