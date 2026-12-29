// Réponses des robots pour les modes ajoutés en décembre 2026 (voir robots.js).
// { direct: … } passe par l'événement « direct » (dessins en cours) au lieu de joueur:repondre.

const auHasard = (liste) => liste[Math.floor(Math.random() * liste.length)];
const entier = (min, max) => min + Math.floor(Math.random() * (max - min + 1));

function traits() {
  const p = Array.from({ length: 12 }, () => [entier(0, 1000), entier(0, 750)]).flat();
  return [{ t: 'trait', c: entier(1, 15), e: entier(0, 4), p }, { t: 'suite', p: [500, 300, 510, 320] }, { t: 'pot', c: entier(0, 15), x: entier(0, 999), y: entier(0, 749) },
    ...(Math.random() < 0.2 ? [{ t: 'annuler' }] : [])];
}

export const robotsNouveaux = {
  dessin: {
    choisir: () => ({ mot: entier(0, 2) }),
    dessiner: () => ({ direct: { operations: traits() } }),
    // Le robot triche un peu : sans cela, il ne trouverait jamais.
    deviner: (vue, salle) => ({ proposition: Math.random() < 0.3 ? salle?.etatMode.mot ?? 'Soleil' : ['Fraise', 'Un chat', 'Tour Eiffel'][entier(0, 2)] }),
  },
  'telephone-dessine': {
    ecrire: (vue) => ({ texte: vue.idees[entier(0, 2)] }),
    dessiner: () => (Math.random() < 0.5 ? { direct: { operations: traits() } } : { fini: true }),
    deviner: () => ({ texte: ['Un chat sur un tracteur', 'Une mamie en colère', 'Aucune idée, vraiment'][entier(0, 2)] }),
    voter: (vue) => ({ vote: vue.candidats[entier(0, vue.candidats.length - 1)].index }),
  },
  menteur: {
    jouer(vue) {
      const valeurs = [1, 2, 3, 4, 5, 6].filter((valeur) => vue.minimums[valeur - 1] !== null);
      if (vue.peutContester && (valeurs.length === 0 || Math.random() < 0.3)) return { menteur: true };
      const valeur = valeurs[entier(0, valeurs.length - 1)];
      return { valeur, quantite: vue.minimums[valeur - 1] };
    },
  },
  'village-endormi': {
    carte: () => ({ vu: true }),
    nuit: (vue) => ({ cible: Math.random() < 0.1 ? null : auHasard(vue.joueurs).id }),
    voter: (vue) => ({ cible: Math.random() < 0.15 ? null : auHasard(vue.joueurs).id }),
    viser: (vue) => ({ cible: auHasard(vue.joueurs).id }),
    debattre: () => ({ pret: true }),
  },
  rebus: {
    // Le robot triche un peu : au hasard, il ne trouverait jamais.
    deviner: (vue, salle) => ({ texte: Math.random() < 0.3 ? salle?.etatMode.questions[salle.etatMode.indexQuestion].reponse ?? 'Titanic' : ['Titanic', 'Un chat', 'Boulanger', 'Paris', 'Aucune idée'][entier(0, 4)] }),
  },
  'plus-ou-moins': { repondre: () => ({ choix: entier(0, 1) }) },
  'vrai-faux': { repondre: () => ({ vrai: Math.random() < 0.5 }) },
  sondage: { repondre: () => ({ essais: [['Téléphone', 'Clés', 'Café', 'Voisins', 'Chat'][entier(0, 4)], 'Dormir', 'Rien du tout'].slice(0, entier(1, 3)) }) },
  'dans-l-ordre': { repondre: () => ({ ordre: [[0, 1, 2, 3], [3, 1, 0, 2], [2, 3, 1, 0]][entier(0, 2)] }) },
  'deux-verites': {
    ecrire: () => ({ phrases: ['J\'ai déjà gagné un concours de mangeurs de tartes aux myrtilles dans les Vosges', 'Je parle trois langues', 'J\'ai peur des pigeons'], mensonge: entier(0, 2) }),
    voter: () => ({ vote: entier(0, 2) }),
  },
  'mot-interdit': {
    preparation: (vue) => (vue.role === 'parler' ? { commencer: true } : undefined),
    parler: (vue) => ({ carte: vue.carte, ...(Math.random() < 0.7 ? { trouvePar: vue.devineurs[entier(0, vue.devineurs.length - 1)]?.id } : { passer: true }) }),
    censurer: (vue) => (Math.random() < 0.1 ? { carte: vue.carte, interdit: true } : undefined),
  },
  // Le robot triche un peu : au hasard, il ne dépasserait jamais trois couleurs.
  'suite-infernale': {
    jouer: (vue, salle) => ({ place: vue.nombre, couleur: Math.random() < 0.93 ? salle?.etatMode.suite[vue.nombre] ?? entier(0, 3) : entier(0, 3) }),
  },
  rafale: {
    observer: (vue) => (vue.type === 'reflexe' && Math.random() < 0.1 ? { appui: true } : undefined),
    jouer({ type, defi }) {
      if (type === 'reflexe') return { appui: true };
      if (type === 'chrono') return Math.random() < 0.2 ? { appui: true } : undefined;
      if (type === 'memoire') return { sequence: Array.from({ length: 5 }, () => entier(0, 3)) };
      if (type === 'suite') return { ordre: defi.cases.map((_, i) => defi.cases.indexOf(i + 1)) };
      if (type === 'couleur') return { reponse: Math.random() < 0.8 ? defi.encre : entier(0, 3) };
      if (type === 'intrus') return { reponse: defi.grille.findIndex((emoji) => defi.grille.indexOf(emoji) === defi.grille.lastIndexOf(emoji)) };
      return { reponse: defi.choix[entier(0, 3)] };
    },
  },
};
