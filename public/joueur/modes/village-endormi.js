// Écrans du Village endormi sur le téléphone. La nuit, l'écran est le même pour tous : rien ne
// doit distinguer un loup d'un villageois, ni les couleurs, ni les gestes, ni une vibration.

// « pour-voir » : regarder sa carte n'est pas un tour de jeu, le bandeau dit « Regarde la TV ».
const CARTE_VE = '<div class="ve-ma-carte pour-voir" data-champ="carte"></div>';
const GRILLE_VE = '<div class="ve-grille" data-champ="grille"></div><p class="ve-confirmation" data-champ="confirmation" role="status"></p>';
const HOTE_VE = '<button class="bouton secondaire en-bas pour-voir" data-champ="hote" hidden></button>';

const ecranVe = (nom, html) => {
  const champ = ajouterEcran(`village-endormi-${nom}`, html + HOTE_VE);
  champ.hote.addEventListener('click', envoyerSuivant);
  return champ;
};

const ecransVe = {
  carte: ecranVe('carte', `<p class="ve-consigne">Ta carte. Garde-la pour toi.</p>${CARTE_VE.replace(' pour-voir', '')}<button class="bouton" data-champ="valider">J'ai vu ma carte</button>`),
  nuit: ecranVe('nuit', `<p class="discret" data-champ="info"></p><p class="ve-consigne" data-champ="consigne"></p>${GRILLE_VE}`),
  voter: ecranVe('voter', `<p class="ve-consigne">Qui le village élimine-t-il ?</p>${GRILLE_VE}`),
  viser: ecranVe('viser', `<p class="ve-consigne">Tu es éliminé. Qui emportes-tu ?</p>${GRILLE_VE}`),
  debattre: ecranVe('debattre', `<p class="ve-consigne">Débattez à voix haute.</p>${CARTE_VE}<button class="bouton" data-champ="valider">Prêt à voter</button>`),
  ecouter: ecranVe('ecouter', `<p class="ve-consigne" data-champ="texte"></p>${CARTE_VE}`),
  elimine: ecranVe('elimine', `<p class="ve-consigne">Tu es éliminé. Regarde, et tais-toi.</p><p class="discret" data-champ="texte"></p>
    <div class="pour-voir ve-curieux"><p class="ve-secrets" data-champ="secrets"></p><button class="bouton secondaire" data-champ="curieux">Maintiens : qui est qui ?</button></div>`),
  spectateur: ecranVe('spectateur', '<p class="ve-consigne">Tu joueras la prochaine partie.</p><p class="discret" data-champ="texte"></p>'),
};
const resultatVe = ecranResultat('village-endormi-resultat');

// ---------- Voir en secret : tant que le doigt appuie ----------

function tantQuOnAppuie(element, montrer) {
  const cacher = () => montrer(false);
  element.addEventListener('pointerdown', () => montrer(true));
  for (const fin of ['pointerup', 'pointercancel', 'pointerleave', 'blur']) element.addEventListener(fin, cacher);
  element.addEventListener('keydown', ({ key }) => { if (key === ' ' || key === 'Enter') montrer(true); });
  element.addEventListener('keyup', cacher);
  element.addEventListener('contextmenu', (evenement) => evenement.preventDefault());
}

// La carte n'est refaite que si elle change : un état reçu pendant l'appui ne la referme pas.
function poserCarteVe(champ, carte) {
  const cle = JSON.stringify(carte);
  if (champ.carte.dataset.cle === cle) return;
  champ.carte.dataset.cle = cle;
  const bouton = creer('button', 've-appui');
  bouton.setAttribute('aria-label', 'Maintiens pour voir ta carte');
  const dessin = carteARetourner(carte.role);
  const regle = creer('div', 've-regle', '', creer('p', '', carte.regle), ...carte.memo.map((ligne) => creer('p', 've-memo', ligne)));
  const aide = creer('p', 'discret ve-aide', 'Maintiens la carte pour la voir.');
  bouton.append(dessin);
  regle.hidden = true;
  tantQuOnAppuie(bouton, (visible) => {
    dessin.classList.toggle('montre', visible);
    regle.hidden = !visible;
    aide.hidden = visible;
    if (visible && champ.valider) champ.valider.disabled = champ.valider.dataset.fait === 'oui';
  });
  champ.carte.replaceChildren(bouton, regle, aide);
}

tantQuOnAppuie(ecransVe.elimine.curieux, (visible) => { ecransVe.elimine.secrets.classList.toggle('visible', visible); });

// ---------- La grille ----------

function remplirGrilleVe(champ, vue) {
  const cases = [...vue.joueurs, { id: 'personne', pseudo: 'Personne' }].map(({ id, pseudo, couleur }) => {
    const bouton = creer('button', 've-case', '', ...(couleur ? [pastilleVe(couleur)] : []), creer('span', '', pseudo));
    bouton.classList.toggle('choisi', vue.choix === id);
    bouton.append(...(vue.marques ?? []).filter((marque) => marque.id === id).map(({ couleur: autre }) => pastilleVe(autre, 've-marque')));
    bouton.addEventListener('click', () => {
      if (vue.interdits.includes(id)) champ.confirmation.textContent = 'Pas cette personne.';
      else socket.emit('joueur:repondre', { cible: id === 'personne' ? null : id });
    });
    return bouton;
  });
  champ.grille.replaceChildren(...cases);
  champ.confirmation.textContent = vue.confirmation ?? (vue.choix ? 'C\'est noté. Tu peux encore changer.' : '');
}

function pastilleVe(couleur, classe = '') {
  const element = creer('span', `pastille ${classe}`);
  element.style.setProperty('--couleur', `var(--joueur-${couleur})`);
  return element;
}

function communVe(champ, vue) {
  champ.hote.hidden = !vue.actionHote;
  champ.hote.textContent = vue.actionHote ?? '';
  if (champ.texte) champ.texte.textContent = vue.texte;
  if (vue.carte) poserCarteVe(champ, vue.carte);
}

function boutonFaitVe(champ, fait, actif) {
  champ.valider.dataset.fait = fait ? 'oui' : 'non';
  champ.valider.disabled = fait || !actif;
}

ecransVe.carte.valider.addEventListener('click', () => socket.emit('joueur:repondre', { vu: true }));
ecransVe.debattre.valider.addEventListener('click', () => socket.emit('joueur:repondre', { pret: true }));

let partieVe = '';

modesJoueur['village-endormi'] = {
  remplirReglages: remplirReglagesVe,
  carte(vue) {
    communVe(ecransVe.carte, vue);
    // Il faut avoir regardé sa carte avant de dire qu'on l'a vue.
    const cle = JSON.stringify([vue.code, vue.carte]);
    if (cle !== partieVe || vue.vue) boutonFaitVe(ecransVe.carte, vue.vue, false);
    partieVe = cle;
  },
  nuit(vue) {
    communVe(ecransVe.nuit, vue);
    ecransVe.nuit.info.textContent = vue.info;
    ecransVe.nuit.consigne.textContent = vue.consigne;
    remplirGrilleVe(ecransVe.nuit, vue);
  },
  voter(vue) { communVe(ecransVe.voter, vue); remplirGrilleVe(ecransVe.voter, vue); },
  viser(vue) { communVe(ecransVe.viser, vue); remplirGrilleVe(ecransVe.viser, vue); },
  debattre(vue) { communVe(ecransVe.debattre, vue); boutonFaitVe(ecransVe.debattre, vue.pret, true); },
  ecouter(vue) { communVe(ecransVe.ecouter, vue); },
  elimine(vue) {
    communVe(ecransVe.elimine, vue);
    ecransVe.elimine.secrets.textContent = vue.cartes.map(({ pseudo, nom }) => `${pseudo} : ${nom}`).join('\n');
  },
  spectateur(vue) { communVe(ecransVe.spectateur, vue); },
  resultat(vue) {
    resultatVe(vue, { titre: vue.gagne ? `Gagné ! +${vue.points}` : `Perdu${vue.points ? `. +${vue.points}` : ''}`, juste: vue.gagne, detail: `Tu étais : ${vue.nomRole}.` });
  },
};

// ---------- Les cartes choisies par l'hôte ----------

// Chaque appui part au serveur, qui accepte la composition ou dit pourquoi elle ne se joue pas.
function remplirReglagesVe({ valeurs, options, composition }) {
  document.getElementById('ve-choix-debat').replaceChildren(...options.debats.map(({ id, libelle }) => boutonReglage(libelle, valeurs.debat === id, () => envoyerReglages({ debat: id }))));
  const { cartes, refus, roles, joueurs, choisie, adaptee, proposition } = composition;
  const affichees = refus?.cartes ?? cartes;
  document.getElementById('ve-choix-cartes').replaceChildren(...roles.map(({ id, nom, maximum }) => {
    const nombre = affichees[id];
    const changer = (signe, pas, possible) => {
      const bouton = creer('button', 've-pas', signe);
      bouton.setAttribute('aria-label', `${nom} : ${signe === '+' ? 'une de plus' : 'une de moins'}`);
      bouton.disabled = !possible;
      bouton.addEventListener('click', () => envoyerReglages({ cartes: { ...affichees, [id]: nombre + pas } }));
      return bouton;
    };
    return creer('div', 've-ligne', '', creer('span', '', nom), changer('−', -1, nombre > 0), creer('b', '', String(nombre)), changer('+', 1, nombre < maximum));
  }));
  const enTexte = (celles) => roles.filter(({ id }) => celles[id]).map(({ id, nom }) => `${celles[id]} ${nom}`).join(', ');
  const etat = document.getElementById('ve-etat-cartes');
  etat.classList.toggle('refus', Boolean(refus));
  if (refus) etat.textContent = `${refus.raison} Le serveur propose : ${enTexte(proposition)}.`;
  else if (adaptee) etat.textContent = 'Le nombre de joueurs a changé : le serveur a adapté les cartes.';
  else etat.textContent = choisie ? `${joueurs} cartes, ${joueurs} joueurs. Tes cartes sont prêtes.` : 'Cartes proposées par le serveur. Change ce que tu veux.';
  const proposer = document.getElementById('ve-proposer');
  proposer.disabled = !refus && !choisie && !adaptee;
  proposer.onclick = () => envoyerReglages({ cartes: null });
}
