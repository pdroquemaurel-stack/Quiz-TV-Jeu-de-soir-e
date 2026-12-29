// Réponses des robots pour les modes ajoutés en décembre 2026 (voir robots.js).
// { direct: … } passe par l'événement « direct » (dessins en cours) au lieu de joueur:repondre.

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
};
