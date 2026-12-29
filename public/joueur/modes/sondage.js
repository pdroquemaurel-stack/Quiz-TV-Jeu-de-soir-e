// Écrans du Sondage sur le téléphone.

const repondreSo = ajouterEcran('sondage-repondre', `<p class="gros-texte" data-champ="texte"></p><p class="discret">Jusqu'à trois réponses. Les plus banales rapportent le plus.</p>
  <form class="ds-form jr-champs" data-champ="formulaire">${[1, 2, 3].map((i) => `<input class="champ-mot" maxlength="40" autocomplete="off" enterkeyhint="${i < 3 ? 'next' : 'send'}" aria-label="Réponse ${i}" placeholder="Réponse ${i}">`).join('')}
  <button class="bouton">Valider</button></form>`);
const envoyeSo = ecranPatience('sondage-envoye');
const resultatSo = ajouterEcran('sondage-resultat', `<div class="carte-resultat" data-champ="carte"></div><ul class="so-essais" data-champ="essais"></ul>
  <p data-champ="rang"></p><button class="bouton en-bas" data-champ="suivant">Suivant</button>`);
const champsSo = [...repondreSo.formulaire.querySelectorAll('input')];

resultatSo.suivant.addEventListener('click', envoyerSuivant);
// Entrée passe au champ suivant, et n'envoie qu'au dernier.
champsSo.forEach((champ, i) => champ.addEventListener('keydown', (evenement) => {
  if (evenement.key !== 'Enter' || i === champsSo.length - 1) return;
  evenement.preventDefault();
  champsSo[i + 1].focus();
}));
repondreSo.formulaire.addEventListener('submit', (evenement) => {
  evenement.preventDefault();
  const essais = champsSo.map((champ) => champ.value.trim()).filter(Boolean);
  if (essais.length) socket.emit('joueur:repondre', { essais });
});

modesJoueur.sondage = {
  repondre(vue) {
    repondreSo.texte.textContent = vue.texte;
    for (const champ of champsSo) viderSiNouveau(champ, `${vue.numero}:${vue.texte}`);
  },
  envoye(vue) { envoyeSo(vue, vue.reponse.join(', '), 'On verra si tu es aussi prévisible que prévu.'); },
  resultat(vue) {
    resultatSo.carte.textContent = vue.points ? `+${vue.points}` : 'Rien. Trop original.';
    resultatSo.carte.classList.toggle('juste', vue.points > 0);
    resultatSo.essais.replaceChildren(...(vue.essais ?? []).map(({ texte, place }) => creer('li', place >= 0 ? 'juste' : '', `${texte} : ${place >= 0 ? `n° ${place + 1}` : 'pas au classement'}`)));
    resultatSo.rang.textContent = `${texteRang(vue.rang)} · ${vue.score} points`;
    resultatSo.suivant.hidden = !vue.estHote;
  },
};
