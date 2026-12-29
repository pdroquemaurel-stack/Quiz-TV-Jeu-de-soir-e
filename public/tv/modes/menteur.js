// Écrans du Menteur sur la TV.

const encheresMt = ajouterEcran('menteur-encheres', `${HAUT_TV}
  <div class="mt-centre"><div class="mt-enchere" data-champ="enchere"></div><p class="mt-tour" data-champ="tour"></p></div>
  <ul class="mt-joueurs" data-champ="joueurs"></ul><p class="attente" data-champ="total"></p>`);
const revelationMt = ajouterEcran('menteur-revelation', `<div class="mt-verdict"><h1 data-champ="titre"></h1><p data-champ="detail"></p></div>
  <ul class="mt-joueurs deux" data-champ="joueurs"></ul>`);

const joueurMt = (salle, joueurId) => salle.joueurs.find((joueur) => joueur.id === joueurId);

function ligneMt(salle, { joueurId, nombre, des }, actif, valeur) {
  const joueur = joueurMt(salle, joueurId);
  const ligne = creer('li', `mt-joueur${actif ? ' actif' : ''}`, '', pastille(joueur.couleur), creer('span', 'pseudo', joueur.pseudo));
  const main = creer('span', 'mt-des');
  main.innerHTML = (des ?? Array(nombre).fill(null)).map(deSvg).join('');
  if (des) [...main.children].forEach((de, i) => de.classList.toggle('compte', des[i] === valeur || des[i] === 1));
  ligne.append(main);
  griserSiDeconnecte(ligne, joueur);
  return ligne;
}

function afficherEncheresMt(salle, nouvelleEtape) {
  const { manche, tour, enchere, mains, totalDes, tempsRestantMs } = salle.etatMode;
  remplirHaut(encheresMt, `Manche ${manche}`, tempsRestantMs, nouvelleEtape);
  if (nouvelleEtape) sonner(enchere ? 'reponse' : 'lancement');
  encheresMt.enchere.classList.toggle('vide', !enchere);
  if (enchere) {
    encheresMt.enchere.replaceChildren(creer('span', 'mt-pseudo', `${joueurMt(salle, enchere.joueurId).pseudo} dit`), creer('strong', '', `${enchere.quantite} ×`));
    encheresMt.enchere.insertAdjacentHTML('beforeend', deSvg(enchere.valeur));
  } else encheresMt.enchere.textContent = 'Les dés sont jetés';
  if (nouvelleEtape) {
    encheresMt.enchere.style.animation = 'none';
    void encheresMt.enchere.offsetWidth;
    encheresMt.enchere.style.animation = '';
  }
  encheresMt.tour.textContent = `À ${joueurMt(salle, tour).pseudo} : ${enchere ? 'monter, ou « Menteur ! »' : 'ouvrir les enchères'}`;
  encheresMt.joueurs.replaceChildren(...mains.map((main) => ligneMt(salle, main, main.joueurId === tour)));
  encheresMt.total.textContent = `${totalDes} dés sur la table. Les étoiles sont des jokers.`;
}

function afficherRevelationMt(salle, nouvelleEtape) {
  const { enchere, mains, bilan } = salle.etatMode;
  const nomDe = (joueurId) => joueurMt(salle, joueurId).pseudo;
  if (nouvelleEtape) sonner('revelation');
  revelationMt.titre.textContent = `${nomDe(bilan.accusateur)} crie « Menteur ! »`;
  const verite = bilan.tenue ? 'c\'était vrai' : 'c\'était du vent';
  const fin = bilan.fin ? ` ${nomDe(bilan.perdant)} n'a plus de dé : fin du jeu.` : ` ${nomDe(bilan.perdant)} perd un dé.`;
  revelationMt.detail.textContent = `${texteEnchere(enchere)} annoncés, ${bilan.nombre} sur la table : ${verite}.${fin}`;
  revelationMt.joueurs.replaceChildren(...mains.map((main) => ligneMt(salle, main, main.joueurId === bilan.perdant, enchere.valeur)));
}

modesTv.menteur = { encheres: afficherEncheresMt, revelation: afficherRevelationMt };
