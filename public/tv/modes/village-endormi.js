// Écrans du Village endormi sur la TV. Aucun rôle d'un joueur en vie n'arrive jusqu'ici.

const HAUT_VE = `<div class="ve-haut"><p class="numero" data-champ="numero"></p><ul class="ve-compo" data-champ="compo"></ul><p class="chrono" data-champ="chrono"></p></div>`;

const distributionVe = ajouterEcran('village-endormi-distribution', `<div class="ve-decor" data-champ="decor"></div>${HAUT_VE}
  <div class="ve-centre" data-champ="centre"></div><div class="ve-paquet" data-champ="paquet"></div><ul class="ve-table" data-champ="table"></ul>`, 've-ecran nuit');
const [nuitVe, jourVe] = ['nuit', 'jour'].map((moment) => ajouterEcran(`village-endormi-${moment}`, `<div class="ve-decor" data-champ="decor"></div>${HAUT_VE}
  <div class="ve-centre" data-champ="centre"></div><ul class="ve-joueurs" data-champ="joueurs"></ul>`, `ve-ecran ${moment}`));
const finVe = ajouterEcran('village-endormi-fin', REVELATION_TV);

// ---------- Le décor : le même village, de nuit et de jour ----------

const maisonVe = (x, y, l, toit, mur, allumee) => `<g transform="translate(${x} ${y})"><path d="M0 0h${l}v150H0Z" fill="${mur}"/><path d="M-24 6 ${l / 2} -${l * 0.55} ${l + 24} 6Z" fill="${toit}"/>
  <path class="${allumee ? 've-fenetre' : ''}" d="M${l * 0.18} 36h${l * 0.22}v40h-${l * 0.22}ZM${l * 0.6} 36h${l * 0.22}v40h-${l * 0.22}Z" fill="${allumee ? '#FFD23F' : '#241A52'}"/></g>`;

function decorVe(nuit) {
  const [loin, pres] = nuit ? ['#2B2168', '#1A1244'] : ['#9ED36A', '#6FB548'];
  const murs = nuit ? ['#3B2F7C', '#43368A', '#352A70'] : ['#FFF1CC', '#FFE0C2', '#FFF8E2'];
  const toits = nuit ? ['#241A52', '#2A1F5E', '#20174A'] : ['#E4572E', '#2F6BFF', '#C24A8A'];
  const village = [[90, 640, 150], [330, 660, 130], [560, 625, 170], [1180, 640, 150], [1430, 620, 180], [1700, 655, 140]]
    .map(([x, y, l], i) => maisonVe(x, y, l, toits[i % 3], murs[i % 3], i % 2 === 0)).join('');
  const ciel = nuit
    ? `${[[180, 150], [420, 90], [700, 180], [1010, 80], [1290, 170], [1480, 70], [320, 280], [880, 260], [1160, 300]].map(([x, y], i) => `<g class="ve-etoile" style="animation-delay:${i * 430}ms">${etoile(x, y, 12 + (i % 3) * 5)}</g>`).join('')}
      <g class="ve-astre"><circle cx="1690" cy="250" r="90" fill="#FFE9A8"/><circle cx="1664" cy="226" r="16" fill="#F1D37E"/><circle cx="1716" cy="276" r="22" fill="#F1D37E"/><circle cx="1722" cy="212" r="9" fill="#F1D37E"/></g>`
    : `<g class="ve-astre"><circle cx="1690" cy="250" r="86" fill="#FFD23F"/></g><g fill="#fff" class="ve-nuage"><path d="M200 220q10-60 70-50 40-50 90 0 60-6 60 50Z"/><path d="M1080 150q8-46 54-38 30-38 70 0 46-4 46 38Z"/></g>`;
  return `<svg viewBox="0 0 1920 1080" preserveAspectRatio="none">${ciel}<path d="M0 720q300-120 620-40t680-20 620 40v380H0Z" fill="${loin}"/>${village}<path d="M0 800q420-70 900-20t1020-30v330H0Z" fill="${pres}"/></svg>`;
}

const poserDecorVe = (champ, nuit) => { champ.decor.firstElementChild ?? (champ.decor.innerHTML = decorVe(nuit)); };

// ---------- Morceaux communs ----------

function remplirHautVe(champ, salle, titre) {
  const { composition, tempsRestantMs } = salle.etatMode;
  champ.numero.textContent = titre;
  champ.compo.replaceChildren(...composition.map(({ nom, nombre }) => creer('li', '', nombre > 1 ? `${nombre} ${nom}${/s$/.test(nom) ? '' : 's'}` : nom)));
  lancerChrono(champ.chrono, tempsRestantMs);
}

// Barnabé raconte : bavard ou discret, puisque c'est lui qui mène le jeu. Muet, il reste le titre.
function raconterVe(champ, salle, { titre, moment, valeurs = {}, cartes = [] }) {
  const bulle = creer('div', 'barnabe ve-barnabe');
  bulle.id = `${champ.centre.closest('main').dataset.ecran}-barnabe`;
  const texteVe = creer('div', 've-recit', '', creer('h1', '', titre), bulle);
  champ.centre.replaceChildren(texteVe, ...(cartes.length ? [creer('div', 've-revelees', '', ...cartes)] : []));
  faireParler(bulle.id, salle, moment, `${salle.numeroPartie}:${salle.etatMode.numero}`, valeurs);
}

const pseudoVe = (salle, joueurId) => joueurDeSalle(salle, joueurId)?.pseudo ?? '';

function animalVe(numero, humeur) {
  const element = creer('span', 've-animal');
  element.innerHTML = animalSvg(numero, humeur);
  return element;
}

// Les maisons du bas : les vivants avec leur animal, les éliminés avec leur carte.
function remplirJoueursVe(champ, salle, { humeur = 'neutre', faits = [], votes = [] } = {}) {
  const { vivants, morts } = salle.etatMode;
  const cases = salle.joueurs.filter(({ id }) => vivants.includes(id) || morts.some((mort) => mort.id === id)).map(({ id, pseudo, couleur, connecte }) => {
    const mort = morts.find((celui) => celui.id === id);
    const element = creer('li', mort ? 'mort' : '');
    if (mort) {
      const carte = creer('span', 've-mini');
      carte.innerHTML = carteVillage(mort.role);
      element.append(carte);
    } else element.append(animalVe(couleur, connecte ? humeur : 'endormi'));
    element.append(creer('span', 'pseudo', pseudo));
    if (faits.includes(id)) element.append(creer('b', 've-fait', '✓'));
    const voix = votes.filter(({ cible }) => cible === id).map(({ votant }) => votant);
    if (voix.length) element.append(creer('span', 've-voix', '', pastillesDe(salle, voix)));
    return element;
  });
  champ.joueurs.replaceChildren(...cases);
}

// Une carte qui se retourne sous les yeux de tous : son propriétaire est éliminé.
function carteReveleeVe(salle, joueurId, retard) {
  const { role } = salle.etatMode.morts.find(({ id }) => id === joueurId);
  const carte = carteARetourner(role);
  setTimeout(() => carte.classList.add('montre'), 900 + retard * 500);
  return creer('figure', '', '', carte, creer('figcaption', '', pseudoVe(salle, joueurId)));
}

// ---------- La distribution ----------

// Les cartes partent du paquet et volent, face cachée, jusqu'à chaque joueur.
function distribuerVe(cases) {
  const echelle = document.getElementById('scene').getBoundingClientRect().width / 1920;
  const depart = distributionVe.paquet.getBoundingClientRect();
  cases.forEach((element, i) => {
    const carte = element.querySelector('.ve-carte');
    const arrivee = carte.getBoundingClientRect();
    const dx = (depart.left + depart.width / 2 - arrivee.left - arrivee.width / 2) / echelle;
    const dy = (depart.top + depart.height / 2 - arrivee.top - arrivee.height / 2) / echelle;
    carte.animate([
      { transform: `translate(${dx}px, ${dy}px) rotate(-20deg) scale(0.9)`, opacity: 0 },
      { transform: `translate(${dx}px, ${dy}px) rotate(-20deg) scale(0.9)`, opacity: 1, offset: 0.05 },
      { transform: `translate(${dx * 0.35}px, ${dy * 0.35 - 90}px) rotate(${i % 2 ? 200 : -200}deg) scale(1.15)`, offset: 0.55 },
      { transform: `rotate(${i % 2 ? 360 : -360}deg)`, opacity: 1 },
    ], { duration: 900, delay: 500 + i * 280, easing: 'cubic-bezier(0.3, 0.7, 0.3, 1)', fill: 'backwards' });
    if (!premierEtatRecu) jouerSon('reponse', { dans: 0.5 + i * 0.28 });
  });
}

const TITRES_ANNONCE = {
  aube: ({ morts }, noms) => (morts.length ? [`${noms} ne se réveille${morts.length > 1 ? 'nt' : ''} pas`, 'villageMort'] : ['Tout le monde s\'est réveillé', 'villageCalme']),
  verdict: ({ morts, exAequo, bouffon }, noms) => {
    if (bouffon) return [`Le village élimine ${noms}`, 'villageBouffon'];
    return morts.length ? [`Le village élimine ${noms}`, 'villageCondamne'] : [exAequo ? 'Égalité : personne n\'est éliminé' : 'Personne n\'est éliminé', 'villageGrace'];
  },
  tir: ({ morts, tireur }, noms, salle) => [morts.length ? `${pseudoVe(salle, tireur)} emporte ${noms}` : `${pseudoVe(salle, tireur)} n'a visé personne`, 'villageTir'],
};

const FINS_VE = { village: ['Le village a gagné', 'victoire'], loups: ['Les loups ont gagné', 'rate'], personne: ['Il ne reste personne', 'rate'] };

const MOMENTS_DU_JOUR = {
  annonce(salle, nouvelleEtape) {
    const { evenement } = salle.etatMode;
    remplirJoueursVe(jourVe, salle, { votes: evenement.votes });
    if (!nouvelleEtape) return;
    const noms = evenement.morts.map((joueurId) => pseudoVe(salle, joueurId)).join(' et ');
    const [titre, moment] = TITRES_ANNONCE[evenement.type](evenement, noms, salle);
    sonner(evenement.morts.length ? 'rate' : 'revelation');
    raconterVe(jourVe, salle, { titre, moment, valeurs: { pseudo: noms }, cartes: evenement.morts.map((joueurId, i) => carteReveleeVe(salle, joueurId, i)) });
  },
  chasseur(salle, nouvelleEtape) {
    remplirJoueursVe(jourVe, salle, { humeur: 'surpris' });
    if (!nouvelleEtape) return;
    sonner('etape');
    const pseudo = pseudoVe(salle, salle.etatMode.tireur);
    raconterVe(jourVe, salle, { titre: `${pseudo} était le chasseur`, moment: 'villageChasseur', valeurs: { pseudo } });
  },
  debat(salle, nouvelleEtape) {
    remplirJoueursVe(jourVe, salle, { faits: salle.etatMode.prets });
    if (!nouvelleEtape) return;
    sonner('etape');
    raconterVe(jourVe, salle, { titre: 'Qui est un loup ? Débattez', moment: 'villageDebat' });
  },
  vote(salle, nouvelleEtape) {
    remplirJoueursVe(jourVe, salle, { faits: salle.etatMode.ontVote });
    if (!nouvelleEtape) return;
    sonner('etape');
    raconterVe(jourVe, salle, { titre: 'Votez sur vos téléphones', moment: 'villageVote' });
  },
};

modesTv['village-endormi'] = {
  distribution(salle, nouvelleEtape) {
    const { vivants, ontVu, adaptee } = salle.etatMode;
    poserDecorVe(distributionVe, true);
    remplirHautVe(distributionVe, salle, 'Les cartes');
    if (nouvelleEtape) {
      const cases = vivants.map((joueurId) => {
        const { pseudo, couleur } = joueurDeSalle(salle, joueurId);
        const element = creer('li', '', '', carteARetourner(null), creer('p', '', '', pastille(couleur), creer('span', 'pseudo', pseudo)));
        element.dataset.id = joueurId;
        return element;
      });
      distributionVe.table.replaceChildren(...cases);
      distributionVe.table.classList.toggle('charge', vivants.length > 5);
      distributionVe.paquet.innerHTML = dosVillage().repeat(3);
      sonner('etape');
      raconterVe(distributionVe, salle, { titre: adaptee ? 'Cartes adaptées au nombre de joueurs' : 'Regardez votre carte, cachez votre écran', moment: 'villageCartes' });
      distribuerVe(cases);
    }
    for (const element of distributionVe.table.children) {
      element.classList.toggle('vue', ontVu.includes(element.dataset.id));
      // Exclu par l'hôte avant la nuit : sa place reste, barrée, pour ne pas redistribuer les autres.
      element.classList.toggle('exclu', !vivants.includes(element.dataset.id));
    }
  },
  nuit(salle, nouvelleEtape) {
    const { nuit, moment } = salle.etatMode;
    poserDecorVe(nuitVe, true);
    remplirHautVe(nuitVe, salle, `Nuit ${nuit}`);
    remplirJoueursVe(nuitVe, salle, { humeur: 'endormi' });
    if (!nouvelleEtape) return;
    sonner('etape');
    const premiere = moment === 'nuit1';
    raconterVe(nuitVe, salle, { titre: premiere ? 'La nuit tombe. Touchez tous un nom' : 'Encore un nom, tout le monde', moment: premiere ? 'villageNuit' : 'villageRonde' });
  },
  jour(salle, nouvelleEtape) {
    poserDecorVe(jourVe, false);
    remplirHautVe(jourVe, salle, `Jour ${salle.etatMode.nuit}`);
    MOMENTS_DU_JOUR[salle.etatMode.moment](salle, nouvelleEtape);
  },
  fin(salle, nouvelleEtape) {
    if (!nouvelleEtape) return;
    const { gagnant, cartes, parieGagne } = salle.etatMode;
    const [titre, son] = FINS_VE[gagnant];
    sonner(son);
    const toutes = cartes.map(({ id, role }) => {
      const element = creer('li', salle.etatMode.vivants.includes(id) ? '' : 'mort');
      element.innerHTML = carteVillage(role);
      element.append(creer('span', '', pseudoVe(salle, id)));
      return element;
    });
    const bulle = creer('div', 'barnabe');
    bulle.id = 'village-endormi-fin-barnabe';
    afficherRevelation(finVe, salle, 'Fin', `${titre}${parieGagne ? '. Le bouffon aussi' : ''}`, [creer('ul', `ve-cartes-fin ${cartes.length > 5 ? 'charge' : ''}`, '', ...toutes), bulle]);
    faireParler(bulle.id, salle, { village: 'villageVictoire', loups: 'villageLoups', personne: 'villageDesert' }[gagnant], salle.numeroPartie);
  },
};
