// Écrans de La suite infernale sur le téléphone. Chaque touche part au serveur, qui la vérifie.

const ecouterSi = ajouterEcran('suite-infernale-ecouter', `<p class="gros-texte" data-champ="texte"></p><p class="discret" data-champ="detail"></p>
  <div class="si-pads eteints" aria-hidden="true">${[0, 1, 2, 3].map((n) => `<span class="si-pad fond-choix-${n}"><span class="forme choix-${n}"></span></span>`).join('')}</div>`, 'ecran-plein');
const jouerSi = ajouterEcran('suite-infernale-jouer', '<p class="si-compte" data-champ="compte"></p><div class="si-pads" data-champ="pads"></div>', 'ecran-plein');
const finiSi = ecranPatience('suite-infernale-fini');
const resultatSi = ecranResultat('suite-infernale-resultat');

const NOMS_SI = ['Rouge, triangle', 'Bleu, losange', 'Jaune, rond', 'Vert, carré'];
let placeSi = 0;
let longueurSi = 0;
let mancheSi = null;

const afficherCompteSi = () => { jouerSi.compte.textContent = '●'.repeat(placeSi) + '○'.repeat(Math.max(0, longueurSi - placeSi)); };

// Le doigt qui se pose suffit. On compte ici sans attendre le serveur : on joue plus vite que le réseau.
jouerSi.pads.append(...NOMS_SI.map((nom, couleur) => {
  const pad = creer('button', `si-pad fond-choix-${couleur}`, '', creer('span', `forme choix-${couleur}`));
  pad.setAttribute('aria-label', nom);
  pad.addEventListener('pointerdown', (evenement) => {
    evenement.preventDefault();
    if (placeSi >= longueurSi) return;
    vibrer(15);
    socket.emit('joueur:repondre', { couleur, place: placeSi });
    placeSi += 1;
    afficherCompteSi();
  });
  return pad;
}));

// Une nouvelle manche, ou un retour après une coupure : on reprend au compte du serveur.
let connexionSi = null;

modesJoueur['suite-infernale'] = {
  ecouter(vue) {
    mancheSi = null;
    ecouterSi.texte.textContent = 'Regarde la TV !';
    ecouterSi.detail.textContent = `${vue.longueur} couleurs à retenir.`;
  },
  jouer(vue) {
    if (mancheSi !== vue.numero || connexionSi !== socket.id) {
      mancheSi = vue.numero;
      connexionSi = socket.id;
      placeSi = vue.nombre;
      longueurSi = vue.longueur;
    }
    afficherCompteSi();
  },
  fini(vue) {
    mancheSi = null;
    if (vue.juste) finiSi(vue, 'Sans faute !', vue.numero < vue.total ? 'Savoure. La prochaine est plus longue.' : 'Et c\'était la dernière.');
    else finiSi(vue, 'Raté.', `Tu en avais ${vue.nombre} sur ${vue.longueur}.`);
  },
  resultat(vue) {
    mancheSi = null;
    let titre = `+${vue.points}`;
    if (!vue.juste) titre = vue.tropLent ? 'Trop lent' : 'Raté';
    const detail = vue.juste ? `${vue.longueur} couleurs sans faute` : `${vue.nombre} sur ${vue.longueur}${vue.points ? ` : +${vue.points}` : ''}`;
    resultatSi(vue, { titre, juste: vue.juste, detail });
  },
};
