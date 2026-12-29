// Écrans de La rafale sur le téléphone. Le serveur mesure les temps, à la réception.

const annonceRa = ecranPatience('rafale-annonce');
const observerRa = ajouterEcran('rafale-observer', '<div class="ra-zone" data-champ="zone"></div>', 'ecran-plein');
const jouerRa = ajouterEcran('rafale-jouer', '<p class="discret" data-champ="consigne"></p><div class="ra-zone" data-champ="zone"></div>', 'ecran-plein');
const finiRa = ecranPatience('rafale-fini');
const resultatRa = ecranResultat('rafale-resultat');

const TEINTES_RA = ['var(--choix-0)', 'var(--choix-1)', 'var(--choix-2)', 'var(--choix-3)'];
const NOMS_RA = ['Rouge', 'Bleu', 'Jaune', 'Vert'];
let cleRa = null;

const envoyerRa = (contenu) => {
  vibrer(20);
  socket.emit('joueur:repondre', contenu);
};

// Le doigt qui se pose suffit : attendre le « clic » coûterait des centièmes.
function boutonRa(classe, contenu, action) {
  const bouton = creer('button', classe, contenu);
  bouton.addEventListener('pointerdown', (evenement) => {
    evenement.preventDefault();
    action(bouton);
  });
  return bouton;
}

const choixRa = (valeurs, rendre = String) => valeurs.map((valeur) => boutonRa('bouton secondaire ra-choix', rendre(valeur), () => envoyerRa({ reponse: valeur })));

function padsRa(action) {
  return TEINTES_RA.map((teinte, i) => {
    const pad = boutonRa('ra-pad', '', () => action(i, pad));
    pad.style.background = teinte;
    pad.setAttribute('aria-label', NOMS_RA[i]);
    return pad;
  });
}

const ZONES_RA = {
  reflexe: () => [boutonRa('ra-gros vert', 'TOUCHE !', () => envoyerRa({ appui: true }))],
  chrono: ({ cible }) => [boutonRa('ra-gros', `${cible} s ?`, () => envoyerRa({ appui: true }))],
  calcul: ({ texte, choix }) => [creer('p', 'ra-calcul', texte), ...choixRa(choix)],
  foule: ({ cible, choix }) => [creer('p', 'ra-calcul', `${cible} ?`), ...choixRa(choix)],
  intrus: ({ grille }) => grille.map((emoji, place) => boutonRa('ra-case', emoji, () => envoyerRa({ reponse: place }))),
  couleur({ mot, encre }) {
    const titre = creer('p', 'ra-calcul', mot);
    titre.style.color = TEINTES_RA[encre];
    return [titre, ...padsRa((couleur) => envoyerRa({ reponse: couleur }))];
  },
  memoire() {
    const sequence = [];
    const suivi = creer('p', 'ra-calcul', '○○○○○');
    return [suivi, ...padsRa((couleur) => {
      if (sequence.length === 5) return;
      sequence.push(couleur);
      vibrer(15);
      suivi.textContent = '●'.repeat(sequence.length) + '○'.repeat(5 - sequence.length);
      if (sequence.length === 5) envoyerRa({ sequence });
    })];
  },
  // Une mauvaise case secoue, sans plus : on continue.
  suite({ cases }) {
    const ordre = [];
    return cases.map((nombre, place) => boutonRa('ra-case chiffre', String(nombre), (bouton) => {
      if (nombre !== ordre.length + 1) {
        vibrer(60);
        return;
      }
      ordre.push(place);
      bouton.classList.add('fait');
      if (ordre.length === cases.length) envoyerRa({ ordre });
    }));
  },
};

function remplirZoneRa(champ, vue, elements) {
  const cle = `${vue.ecran}:${vue.numero}:${JSON.stringify(vue.defi)}`;
  if (cleRa === cle) return;
  cleRa = cle;
  champ.zone.className = `ra-zone ${vue.type}`;
  champ.zone.replaceChildren(...elements());
}

modesJoueur.rafale = {
  annonce(vue) {
    cleRa = null;
    annonceRa(vue, vue.nom, vue.consigne);
  },
  observer(vue) {
    remplirZoneRa(observerRa, vue, () => (vue.type === 'reflexe'
      ? [boutonRa('ra-gros rouge', 'Attends…', () => envoyerRa({ appui: true }))]
      : [creer('p', 'gros-texte', 'Regarde la TV !')]));
  },
  jouer(vue) {
    jouerRa.consigne.textContent = vue.consigne;
    remplirZoneRa(jouerRa, vue, () => ZONES_RA[vue.type](vue.defi));
  },
  fini(vue) {
    cleRa = null;
    if (vue.fauxDepart) finiRa(vue, 'Faux départ', 'Le vert, c\'était après.');
    else finiRa(vue, 'Joué.', 'Verdict dans un instant.');
  },
  resultat(vue) {
    cleRa = null;
    const temps = vue.mesure === null ? '' : `${(vue.mesure / 1000).toFixed(2).replace('.', ',')} s`;
    let titre = vue.points ? `+${vue.points}` : 'Raté';
    if (vue.fauxDepart) titre = 'Faux départ';
    else if (!vue.repondu) titre = 'Trop lent';
    resultatRa(vue, { titre, juste: vue.points > 0, detail: vue.type === 'chrono' && temps ? `À ${temps} du but` : temps });
  },
};
