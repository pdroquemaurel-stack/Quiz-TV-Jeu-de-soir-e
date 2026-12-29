// Écrans de La rafale sur la TV.

const annonceRa = ajouterEcran('rafale-annonce', `<div class="tv-haut"><p class="numero" data-champ="numero"></p></div>
  <div class="ds-attente"><p class="ra-icone" data-champ="icone"></p><h1 data-champ="nom"></h1><p class="ra-consigne" data-champ="consigne"></p></div>`);
const HAUT_RA = `<div class="tv-haut"><p class="numero" data-champ="numero"></p><div class="barre-temps" data-champ="cadre"><div class="barre-temps-remplie" data-champ="barre"></div></div></div>
  <h1 class="jr-titre centre" data-champ="consigne"></h1><div class="ra-scene" data-champ="scene"></div>`;
const observationRa = ajouterEcran('rafale-observation', HAUT_RA);
const jeuRa = ajouterEcran('rafale-jeu', `${HAUT_RA}${ETIQUETTES_TV}`);
const resultatRa = ajouterEcran('rafale-resultat', REVELATION_TV);

const ICONES_RA = { reflexe: '⚡', calcul: '🧮', intrus: '🕵️', memoire: '🧠', chrono: '⏱️', foule: '👀', couleur: '🎨', suite: '🔢' };
const COULEURS_RA = ['--choix-0', '--choix-1', '--choix-2', '--choix-3'];
const NOMS_COULEURS_RA = ['Rouge', 'Bleu', 'Jaune', 'Vert'];

function pastilleCouleurRa(couleur, i) {
  const rond = creer('span', 'ra-couleur');
  rond.style.background = `var(${COULEURS_RA[couleur]})`;
  rond.style.animationDelay = `${i * 450}ms`;
  return rond;
}

// Ce que la TV montre pendant qu'on joue (les réponses, elles, sont sur les téléphones).
const SCENES_RA = {
  reflexe: () => [creer('span', 'ra-feu vert', 'MAINTENANT')],
  calcul: ({ texte: calcul }) => [creer('span', 'ra-geant', calcul)],
  intrus: ({ grille }) => [creer('span', 'ra-grille', '', ...grille.map((emoji) => creer('i', '', emoji)))],
  memoire: () => [creer('span', 'ra-geant', '? ? ? ? ?')],
  chrono: ({ cible }) => [creer('span', 'ra-geant', `${cible} secondes`)],
  foule: ({ cible }) => [creer('span', 'ra-geant', `Combien de ${cible} ?`)],
  couleur({ mot, encre }) {
    const element = creer('span', 'ra-geant', mot);
    element.style.color = `var(${COULEURS_RA[encre]})`;
    return [element];
  },
  suite: ({ cases }) => [creer('span', 'ra-grille trois', '', ...cases.map((nombre) => creer('i', '', String(nombre))))],
};

const OBSERVATIONS_RA = {
  reflexe: () => [creer('span', 'ra-feu', 'ATTENDEZ…')],
  memoire: ({ sequence }) => sequence.map(pastilleCouleurRa),
  foule: ({ foule }) => [creer('span', 'ra-foule', '', ...foule.map((emoji) => creer('i', '', emoji)))],
};

function solutionRa({ type, defi, montrer }) {
  if (type === 'memoire') return creer('p', 'ra-solution', '', ...montrer.sequence.map(pastilleCouleurRa));
  if (type === 'intrus') return creer('p', 'ra-solution', `L'intrus : ${defi.grille[montrer.reponse]}`);
  if (type === 'couleur') return creer('p', 'ra-solution', `L'encre : ${NOMS_COULEURS_RA[montrer.reponse].toLowerCase()}`);
  if (type === 'calcul') return creer('p', 'ra-solution', `${defi.texte} = ${montrer.reponse}`);
  if (type === 'foule') return creer('p', 'ra-solution', `Il y en avait ${montrer.reponse} ${defi.cible}`);
  return creer('p', 'ra-solution', type === 'chrono' ? `Il fallait ${defi.cible} s` : 'Les plus rapides');
}

const secondesRa = (ms) => `${(ms / 1000).toLocaleString('fr-FR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })} s`;

function lignesRa(salle) {
  const { mesures, type } = salle.etatMode;
  const reussies = mesures.filter(({ mesure }) => mesure !== null).sort((a, b) => a.mesure - b.mesure).slice(0, 5);
  if (reussies.length === 0) return [creer('p', 'jr-detail', 'Personne. Zéro. Un moment rare.')];
  return reussies.map(({ joueurId, mesure }, i) => {
    const joueur = joueurDeSalle(salle, joueurId);
    return creer('p', 'do-ligne ra-ligne', '', creer('b', '', String(i + 1)), pastille(joueur.couleur), creer('span', 'pseudo', joueur.pseudo), creer('strong', '', `${type === 'chrono' ? 'à ' : ''}${secondesRa(mesure)}`));
  });
}

modesTv.rafale = {
  annonce(salle, nouvelleEtape) {
    const { numero, total, type, nom, consigne } = salle.etatMode;
    annonceRa.numero.textContent = `Défi ${numero}/${total}`;
    annonceRa.icone.textContent = ICONES_RA[type];
    annonceRa.nom.textContent = nom;
    annonceRa.consigne.textContent = consigne;
    if (nouvelleEtape) sonner('etape');
  },
  observation(salle, nouvelleEtape) {
    const { numero, total, type, consigne, montrer } = salle.etatMode;
    if (!nouvelleEtape) return;
    observationRa.numero.textContent = `Défi ${numero}/${total}`;
    observationRa.consigne.textContent = type === 'foule' ? `Comptez les ${salle.etatMode.defi.cible}` : consigne;
    observationRa.cadre.style.visibility = 'hidden';
    observationRa.scene.replaceChildren(...OBSERVATIONS_RA[type](montrer ?? {}));
  },
  jeu(salle, nouvelleEtape) {
    const { numero, total, type, consigne, defi, ontRepondu, tempsRestantMs } = salle.etatMode;
    jeuRa.numero.textContent = `Défi ${numero}/${total}`;
    jeuRa.consigne.textContent = consigne;
    jeuRa.cadre.style.visibility = tempsRestantMs === null ? 'hidden' : '';
    const etiquettes = salle.joueurs.filter((joueur) => ontRepondu.includes(joueur.id)).map((joueur) => etiquetteJoueur(joueur, false));
    if (remplirEtiquettes(jeuRa.pastilles, etiquettes) > 0 && !nouvelleEtape) sonner('reponse');
    if (!nouvelleEtape) return;
    sonner('lancement');
    if (tempsRestantMs !== null) viderBarreTemps(jeuRa.barre, tempsRestantMs);
    jeuRa.scene.replaceChildren(...SCENES_RA[type](defi));
  },
  resultat(salle, nouvelleEtape) {
    const { numero, total, nom } = salle.etatMode;
    if (!nouvelleEtape) return;
    sonner('revelation');
    afficherRevelation(resultatRa, salle, `Défi ${numero}/${total}`, nom, [solutionRa(salle.etatMode), ...lignesRa(salle)]);
  },
};
