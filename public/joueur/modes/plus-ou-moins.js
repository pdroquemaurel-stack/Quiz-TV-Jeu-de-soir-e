// Écrans de Plus ou moins sur le téléphone.

const repondrePm = ajouterEcran('plus-ou-moins-repondre', `<div class="pm-enonce" data-champ="enonce"></div>
  <button class="bouton vf-bouton vrai" data-champ="premier"></button><button class="bouton vf-bouton faux" data-champ="second"></button>`);
const envoyePm = ecranPatience('plus-ou-moins-envoye');
const resultatPm = ecranResultat('plus-ou-moins-resultat');

const SIGNES_PM = { valeurs: ['▲', '▼'], equation: ['✔', '✖'] };

[repondrePm.premier, repondrePm.second].forEach((bouton, choix) => {
  bouton.addEventListener('click', () => {
    marquerAppui(bouton);
    socket.emit('joueur:repondre', { choix });
  });
});

function enoncePm({ type, titre, a, b, texte }) {
  if (type === 'equation') return [creer('p', 'pm-equation', texte)];
  return [creer('p', 'discret', titre), creer('p', 'pm-repere', '', a.nom, creer('strong', '', a.valeur)), creer('p', 'gros-texte', `${b.nom} ?`)];
}

function detailPm(vue) {
  const solution = vue.type === 'equation' ? `${vue.texte.split(' = ')[0]} = ${vue.resultat}` : `${vue.b.nom} : ${vue.valeurB}`;
  return vue.bonus ? `${solution}. ${vue.serie} de suite : +${vue.bonus} %` : solution;
}

function remplirReglagesPm({ valeurs, options }) {
  document.getElementById('pm-choix-variantes').replaceChildren(...options.variantes.map(({ id, libelle }) => (
    boutonReglage(libelle, id === valeurs.variante, () => envoyerReglages({ variante: id })))));
  document.getElementById('pm-reglage-niveaux').hidden = valeurs.variante === 'valeurs';
  document.getElementById('pm-choix-niveaux').replaceChildren(...boutonsACocher(options.niveaux, valeurs.niveaux, 'niveaux'));
}

modesJoueur['plus-ou-moins'] = {
  remplirReglages: remplirReglagesPm,
  repondre(vue) {
    repondrePm.enonce.replaceChildren(...enoncePm(vue));
    repondrePm.premier.textContent = `${SIGNES_PM[vue.type][0]} ${vue.choix[0]}`;
    repondrePm.second.textContent = `${SIGNES_PM[vue.type][1]} ${vue.choix[1]}`;
  },
  envoye(vue) { envoyePm(vue, `${vue.choix[vue.reponse]}, donc.`, 'C\'est parti. Impossible de revenir dessus.'); },
  resultat(vue) {
    let titre = vue.juste ? `Bien vu ! +${vue.points}` : 'Raté';
    if (vue.reponse === null) titre = 'Trop lent';
    resultatPm(vue, { titre, juste: vue.juste, detail: detailPm(vue) });
  },
};
