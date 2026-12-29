// Écrans de Plus ou moins sur la TV : deux valeurs à comparer, ou une équation à juger.

const questionPm = ajouterEcran('plus-ou-moins-question', `${HAUT_TV}<h1 class="jr-titre centre" data-champ="titre"></h1>
  <div class="pm-scene" data-champ="scene"></div><div class="vf-choix pm-choix" data-champ="choix"></div>${ETIQUETTES_TV}`);
const revelationPm = ajouterEcran('plus-ou-moins-revelation', REVELATION_TV);

const SIGNES_PM = { valeurs: ['▲', '▼'], equation: ['✔', '✖'] };
const boutonPm = (type, choix, i) => creer('span', i === 0 ? 'vf-vrai' : 'vf-faux', `${SIGNES_PM[type][i]} ${choix[i]}`);
const cartePm = (nom, valeur, classe = '') => creer('div', `pm-carte ${classe}`, '', creer('p', 'pm-nom', nom), creer('p', 'pm-valeur', valeur));

function scenePm({ type, a, b, texte: equation }) {
  if (type === 'equation') return [creer('p', 'pm-equation', equation)];
  return [cartePm(a.nom, a.valeur), creer('span', 'pm-contre', 'puis'), cartePm(b.nom, '?', 'cachee')];
}

const titrePm = ({ type, titre, choix }) => (type === 'equation' ? titre : `${titre} : ${choix[0].toLowerCase()} ou ${choix[1].toLowerCase()} ?`);

function meilleureSeriePm(salle) {
  const [meilleur, longueur] = Object.entries(salle.etatMode.series).sort(([, a], [, b]) => b - a)[0] ?? [];
  if (!longueur || longueur < 2) return 'Aucune série en cours. Tout reste à faire.';
  return `${joueurDeSalle(salle, meilleur)?.pseudo} : ${longueur} de suite, +${Math.min(50, 10 * (longueur - 1))} %`;
}

function solutionPm({ type, a, b, valeurB, texte: equation, resultat, bonne }) {
  if (type === 'equation') {
    return [creer('p', `pm-equation petite ${bonne === 0 ? '' : 'barree'}`, equation), ...(bonne === 0 ? [] : [creer('p', 'jr-detail', `Le bon résultat : ${resultat}`)])];
  }
  return [creer('p', 'pm-ligne', '', creer('span', '', a.nom), creer('strong', '', a.valeur)), creer('p', 'pm-ligne forte', '', creer('span', '', b.nom), creer('strong', '', valeurB))];
}

modesTv['plus-ou-moins'] = {
  question(salle, nouvelleEtape) {
    const { numero, total, type, choix, ontRepondu } = salle.etatMode;
    afficherReponses(questionPm, salle, nouvelleEtape, `${numero}/${total}`, ontRepondu);
    if (!nouvelleEtape) return;
    questionPm.titre.textContent = titrePm(salle.etatMode);
    questionPm.scene.replaceChildren(...scenePm(salle.etatMode));
    questionPm.choix.replaceChildren(boutonPm(type, choix, 0), boutonPm(type, choix, 1));
  },
  revelation(salle, nouvelleEtape) {
    const { numero, total, type, titre, choix, bonne, justes, camps } = salle.etatMode;
    if (!nouvelleEtape) return;
    sonner(justes.length ? 'revelation' : 'rate');
    const tampon = boutonPm(type, choix, bonne);
    tampon.classList.add('vf-tampon', 'pm-tampon');
    afficherRevelation(revelationPm, salle, `${numero}/${total}`, titre, [
      ...solutionPm(salle.etatMode),
      tampon,
      ...camps.map((ids, i) => creer('p', 'vf-camp', `${choix[i]} `, pastillesDe(salle, ids))),
      creer('p', 'jr-discret', meilleureSeriePm(salle)),
    ]);
  },
};
