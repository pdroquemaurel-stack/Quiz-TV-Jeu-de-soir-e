// L'hôte exclut un joueur (docs/exclure-un-joueur.md) : la liste, puis une confirmation.
// À tout moment de la soirée : le serveur envoie joueursSalle à l'hôte seul.
const panneauJoueurs = document.getElementById('panneau-joueurs');
const confirmationExclusion = document.getElementById('confirmation-exclusion');
// 👥 en haut hors d'une partie ; pendant, dans le menu de pause (l'en-tête est déjà plein).
const boutonJoueurs = document.getElementById('bouton-joueurs');
const boutonJoueursPause = document.getElementById('ouvrir-joueurs');
let joueurAExclure = null;

function fermerExclusion() {
  joueurAExclure = null;
  panneauJoueurs.hidden = true;
  confirmationExclusion.hidden = true;
}

// À chaque état reçu : un joueur parti disparaît de la liste, et de la question en cours.
function afficherExclusion({ joueursSalle = [], exclusionTermine, peutTerminer }) {
  boutonJoueurs.hidden = joueursSalle.length === 0 || peutTerminer;
  boutonJoueursPause.hidden = joueursSalle.length === 0;
  if (joueursSalle.length === 0) fermerExclusion();
  document.getElementById('liste-joueurs').replaceChildren(...joueursSalle.map(ligneJoueurSalle));
  document.getElementById('exclusion-termine').hidden = !exclusionTermine;
  if (joueurAExclure && !joueursSalle.some((joueur) => joueur.id === joueurAExclure)) {
    joueurAExclure = null;
    confirmationExclusion.hidden = true;
  }
}

function ligneJoueurSalle(joueur) {
  const ligne = document.createElement('li');
  const pastilleJoueur = document.createElement('span');
  pastilleJoueur.className = 'pastille';
  pastilleJoueur.style.setProperty('--couleur', `var(--joueur-${joueur.couleur})`);
  const pseudo = document.createElement('span');
  pseudo.className = 'pseudo-candidat';
  pseudo.textContent = joueur.connecte ? joueur.pseudo : `${joueur.pseudo} (parti)`;
  const bouton = document.createElement('button');
  bouton.className = 'bouton-exclure';
  bouton.textContent = 'Exclure';
  bouton.setAttribute('aria-label', `Exclure ${joueur.pseudo}`);
  bouton.addEventListener('click', () => {
    joueurAExclure = joueur.id;
    document.getElementById('question-exclusion').textContent = `Exclure ${joueur.pseudo} ?`;
    confirmationExclusion.hidden = false;
  });
  ligne.append(pastilleJoueur, pseudo, bouton);
  return ligne;
}

for (const bouton of [boutonJoueurs, boutonJoueursPause]) bouton.addEventListener('click', () => { panneauJoueurs.hidden = false; });
document.getElementById('fermer-joueurs').addEventListener('click', fermerExclusion);
document.getElementById('annuler-exclusion').addEventListener('click', () => {
  joueurAExclure = null;
  confirmationExclusion.hidden = true;
});
document.getElementById('confirmer-exclusion').addEventListener('click', () => {
  if (joueurAExclure) socket.emit('hote:exclure', joueurAExclure);
  fermerExclusion();
});
