// Barnabé sur la TV : ses humeurs, ses gestes, ses répliques (data/animateur.json), sa voix, et
// ses commentaires pendant les parties. Affichage seulement : le serveur dit ce qu'il a remarqué.

const HUMEURS_HIBOU = {
  neutre: { pupilles: [35, 65, 46, 6], paupieres: 0 },
  ravi: { yeux: 'M25 48q8-11 16 0M59 48q8-11 16 0' },
  blase: { pupilles: [35, 65, 50, 6], paupieres: 17 },
  surpris: { pupilles: [33, 67, 45, 4], bec: 'M42 56h16L50 76Z' },
  sournois: { pupilles: [40, 72, 47, 6], paupieres: 12, sourcils: 'M20 30 42 38M80 30 58 38' },
  endormi: { yeux: 'M24 46q9 8 18 0M58 46q9 8 18 0' },
};

function hibouSvg(humeur = 'neutre') {
  const { pupilles, yeux, paupieres = 0, sourcils, bec = 'M41 57h18L50 72Z' } = HUMEURS_HIBOU[humeur];
  const [x1, x2, y, r] = pupilles ?? [];
  const paupiere = (cx) => `<path d="M${cx - 17} 45a17 17 0 0 1 34 0l-1 ${paupieres - 14}h-32Z" fill="#7C4526"/>`;
  return `<svg class="hibou hibou-${humeur}" viewBox="-8 0 116 108" role="img" aria-label="Barnabé le hibou">
    <g stroke="${CONTOUR}" stroke-width="4" stroke-linejoin="round" stroke-linecap="round">
      <path class="aile" d="M88 58q20 4 18 26-14 4-22-8Z" fill="#7C4526"/>
      <path d="M12 58q-20 4-18 26 14 4 22-8Z" fill="#7C4526"/>
      <path d="M16 40 14 8 38 24Q50 19 62 24L86 8 84 40Q93 100 50 104 7 100 16 40Z" fill="#9A5B34"/>
      <ellipse cx="50" cy="80" rx="23" ry="19" fill="#FFF1CC"/>
      <circle cx="33" cy="45" r="17" fill="#fff"/><circle cx="67" cy="45" r="17" fill="#fff"/>
      ${paupieres ? `<g stroke-width="3">${paupiere(33)}${paupiere(67)}</g>` : ''}
      ${yeux ? `<path d="${yeux}" fill="none"/>` : ''}
      ${sourcils ? `<path d="${sourcils}" fill="none" stroke-width="5"/>` : ''}
      <path class="bec" d="${bec}" fill="#FFC01F"/>
      <path d="M50 92 34 83v19ZM50 92l16-9v19Z" fill="#FF4F8B"/>
    </g>
    ${pupilles ? `<g class="pupilles" fill="${CONTOUR}"><circle cx="${x1}" cy="${y}" r="${r}"/><circle cx="${x2}" cy="${y}" r="${r}"/></g>` : ''}
  </svg>`;
}

// Son humeur selon ce qu'il a à dire. Absent d'ici : neutre.
const HUMEUR_DU_MOMENT = {
  salleVide: 'endormi', roue: 'surpris', podium: 'ravi', ceremonie: 'ravi', dernier: 'sournois',
  deconnexion: 'blase', nouveauLeader: 'surpris', remontee: 'surpris', serie: 'blase',
  serieRatee: 'sournois', tousRates: 'blase', tousJustes: 'ravi', serre: 'surpris',
  echappee: 'blase', derniereManche: 'sournois', accessoire: 'ravi', pause: 'endormi',
};

// ---------- Les répliques ----------

let repliques = null;
const dejaDites = new Set();
// Une réplique par écran : la même tant que la clé ne change pas.
const repliqueDeLaCle = new Map();

fetch('/animateur.json')
  .then((reponse) => reponse.json())
  .then((donnees) => { repliques = donnees; })
  .catch(() => { /* sans répliques, Barnabé se tait et le jeu continue */ });

function choisirReplique(moment, cle, valeurs) {
  const identifiant = `${moment}:${cle}`;
  if (!repliqueDeLaCle.has(identifiant)) {
    const toutes = repliques.moments[moment];
    const neuves = toutes.filter((phrase) => !dejaDites.has(phrase));
    const choix = neuves.length ? neuves : toutes;
    const phrase = choix[Math.floor(Math.random() * choix.length)];
    dejaDites.add(phrase);
    repliqueDeLaCle.set(identifiant, { phrase, nouvelle: true });
  }
  const replique = repliqueDeLaCle.get(identifiant);
  return {
    texte: replique.phrase.replace(/\{(\w+)\}/g, (_, nom) => valeurs[nom] ?? ''),
    nouvelle: replique.nouvelle,
    lue: () => { replique.nouvelle = false; },
  };
}

// Remplit l'emplacement de l'écran. Bavard : les répliques ; discret et muet : rien ici.
function faireParler(idEmplacement, salle, moment, cle, valeurs = {}) {
  const emplacement = document.getElementById(idEmplacement);
  const parle = salle.animateur === 'bavard' && repliques?.moments[moment];
  emplacement.hidden = !parle;
  if (!parle) return;
  const replique = choisirReplique(moment, cle, valeurs);
  if (replique.nouvelle || !emplacement.firstChild) {
    emplacement.innerHTML = `${hibouSvg(HUMEUR_DU_MOMENT[moment])}<p></p>`;
  }
  if (replique.nouvelle) {
    replique.lue();
    direAVoixHaute(salle, replique.texte);
  }
  emplacement.querySelector('p').textContent = replique.texte;
}

const valeursDe = (joueur) => ({ pseudo: joueur.pseudo, animal: nomAnimal(joueur.couleur) });

// ---------- La voix ----------

// Un pari : selon le navigateur de la TV, il n'y a pas de voix. Il babille alors comme avant.
function direAVoixHaute(salle, texte) {
  const synthese = window.speechSynthesis;
  if (!salle.ambiance?.voix || !salle.ambiance.sons || !synthese?.getVoices().some(estFrancaise) || premierEtatRecu) {
    jouerSon('blabla', { dans: 0.7 });
    return;
  }
  synthese.cancel();
  const parole = new SpeechSynthesisUtterance(texte);
  parole.voice = synthese.getVoices().find(estFrancaise);
  parole.lang = 'fr-FR';
  parole.rate = 0.95;
  parole.pitch = 0.6;
  parole.volume = [0, 0.4, 0.8, 1][salle.ambiance.sons];
  baisserMusique(true);
  parole.onend = () => baisserMusique(false);
  parole.onerror = parole.onend;
  synthese.speak(parole);
}

const estFrancaise = (voix) => voix.lang.toLowerCase().startsWith('fr');
// Certains navigateurs ne chargent leurs voix qu'après une première demande.
window.speechSynthesis?.getVoices();

// ---------- En direct, pendant les parties ----------

const DUREE_INTERVENTION_MS = 5000;
let interventionMontree = '';
let minuteurIntervention = null;

// Il passe la tête par le haut de l'écran, dit un mot et s'en va.
function intervenir(salle, moment, cle, valeurs) {
  const bulle = document.getElementById('barnabe-direct');
  if (interventionMontree === cle) return;
  interventionMontree = cle;
  if (salle.animateur !== 'bavard' || premierEtatRecu || !repliques) return;
  bulle.classList.remove('entre');
  faireParler('barnabe-direct', salle, moment, cle, valeurs);
  void bulle.offsetWidth;
  bulle.classList.add('entre');
  clearTimeout(minuteurIntervention);
  minuteurIntervention = setTimeout(cacherIntervention, DUREE_INTERVENTION_MS);
}

function cacherIntervention() {
  clearTimeout(minuteurIntervention);
  document.getElementById('barnabe-direct').hidden = true;
}

function commenterPartie(salle, nouvelleEtape) {
  if (nouvelleEtape) cacherIntervention();
  const { commentaire } = salle;
  if (salle.etat !== 'partie' || salle.pause || !commentaire) return;
  // L'écran d'abord, le commentaire ensuite.
  const cle = `${salle.code}:${salle.numeroPartie}:${commentaire.numero}`;
  if (interventionMontree === cle) return;
  intervenir(salle, commentaire.moment, cle, {
    ...commentaire,
    animal: commentaire.couleur ? nomAnimal(commentaire.couleur) : '',
  });
}
