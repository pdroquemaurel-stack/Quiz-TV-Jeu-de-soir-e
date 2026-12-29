// Écrans de Dessine et devine sur le téléphone.

const choisirDs = ajouterEcran('dessin-choisir', `<p class="gros-texte">À toi de dessiner. Choisis ton mot.</p>
  <div class="ds-mots" data-champ="mots"></div><p class="discret">Sans réponse, tu auras le plus facile.</p>`);
const patienterDs = ajouterEcran('dessin-patienter', '<p class="gros-texte" data-champ="texte"></p><p class="discret">Échauffe tes yeux.</p>');
const dessinerDs = ajouterEcran('dessin-dessiner', '<p class="ds-consigne">Dessine : <strong data-champ="mot"></strong></p><div data-champ="planche"></div>', 'ecran-dessin');
const devinerDs = ajouterEcran('dessin-deviner', `<p class="discret" data-champ="qui"></p><p class="ds-masque-tel" data-champ="masque"></p>
  <p class="discret" data-champ="lettres"></p><p class="ds-retour" data-champ="retour"></p>
  <form class="ds-form en-bas" data-champ="formulaire"><input class="champ-mot" data-champ="saisie" maxlength="40" autocomplete="off" autocapitalize="off" enterkeyhint="send" aria-label="Ta proposition">
  <button class="bouton">Proposer</button></form>`);
const trouveDs = ajouterEcran('dessin-trouve', `<div class="carte-resultat juste"><span data-champ="mot"></span></div>
  <p class="gros-texte" data-champ="points"></p><p class="discret">Garde le secret. Les autres cherchent encore.</p>`);
const resultatDs = ajouterEcran('dessin-resultat', `<div class="carte-resultat" data-champ="carte"></div><p class="gros-texte" data-champ="mot"></p>
  <p data-champ="rang"></p><button class="bouton en-bas" data-champ="suivant">Suivant</button>`);

const NIVEAUX_DS = { 1: 'Facile', 2: 'Moyen', 3: 'Difficile' };
const plancheDs = new PlancheADessin(dessinerDs.planche, (operations) => socket.emit('direct', { operations }));
let dessinEnCoursDs = null;

resultatDs.suivant.addEventListener('click', envoyerSuivant);
devinerDs.formulaire.addEventListener('submit', (evenement) => {
  evenement.preventDefault();
  const proposition = devinerDs.saisie.value.trim();
  if (!proposition) return;
  vibrer(20);
  socket.emit('joueur:repondre', { proposition });
  devinerDs.saisie.value = '';
  // Le clavier reste ouvert : on enchaîne les propositions.
  devinerDs.saisie.focus();
});

// Page rechargée en plein dessin : le serveur renvoie ce qui était déjà fait.
socket.on('direct', ({ tout }) => {
  if (tout && dessinEnCoursDs) plancheDs.charger(tout);
});

modesJoueur.dessin = {
  choisir(vue) {
    dessinEnCoursDs = null;
    choisirDs.mots.replaceChildren(...vue.mots.map(({ texte, niveau }, index) => {
      const bouton = creer('button', `bouton ds-choix niveau-${niveau}`, texte, creer('small', '', NIVEAUX_DS[niveau]));
      bouton.addEventListener('click', () => {
        marquerAppui(bouton);
        socket.emit('joueur:repondre', { mot: index });
      });
      return bouton;
    }));
  },
  patienter(vue) {
    patienterDs.texte.textContent = `${vue.dessinateur} choisit son mot…`;
  },
  dessiner(vue) {
    dessinerDs.mot.textContent = vue.mot;
    const cle = `${vue.numero}:${vue.mot}`;
    if (dessinEnCoursDs === cle) return;
    dessinEnCoursDs = cle;
    plancheDs.charger([]);
    socket.emit('direct', { demander: true });
  },
  deviner(vue) {
    const cle = `${vue.numero}:${vue.dessinateur}`;
    if (devinerDs.saisie.dataset.cle !== cle) {
      devinerDs.saisie.dataset.cle = cle;
      devinerDs.saisie.value = '';
    }
    dessinEnCoursDs = null;
    devinerDs.qui.textContent = `${vue.dessinateur} dessine. C'est quoi ?`;
    devinerDs.masque.textContent = [...vue.masque].map((signe) => (signe === ' ' ? '\u2003' : signe)).join('\u200a');
    const longueurs = vue.masque.split(/[^\p{L}\d_]+/u).filter(Boolean).map((mot) => mot.length);
    devinerDs.lettres.textContent = `${longueurs.join(' + ')} lettres`;
    const { derniere } = vue;
    devinerDs.retour.textContent = derniere ? `${derniere.texte} : ${derniere.presque ? 'tout près, à une lettre !' : 'non.'}` : '';
    devinerDs.retour.classList.toggle('presque', Boolean(derniere?.presque));
  },
  trouve(vue) {
    trouveDs.mot.textContent = vue.mot;
    trouveDs.points.textContent = `+${vue.points}`;
  },
  resultat(vue) {
    dessinEnCoursDs = null;
    const gagne = vue.points > 0;
    let texte = gagne ? `Trouvé ! +${vue.points}` : 'Raté. L\'art contemporain, sans doute.';
    if (vue.jeDessine) texte = gagne ? `${vue.trouvePar} ont compris. +${vue.points}` : 'Personne n\'a compris. Incompris de ton vivant.';
    if (vue.jeDessine && vue.trouvePar === 1) texte = `Une personne a compris. +${vue.points}`;
    resultatDs.carte.textContent = texte;
    resultatDs.carte.classList.toggle('juste', gagne);
    resultatDs.mot.textContent = `C'était : ${vue.mot}`;
    resultatDs.rang.textContent = `${texteRang(vue.rang)} · ${vue.score} points`;
    resultatDs.suivant.hidden = !vue.estHote;
  },
};
