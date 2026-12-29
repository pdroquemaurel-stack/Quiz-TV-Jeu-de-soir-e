// Barnabé sur la TV : ses humeurs, ses gestes, ses répliques (data/animateur.json), sa voix, et
// ses commentaires pendant les parties. Affichage seulement : le serveur dit ce qu'il a remarqué.

// Son expression et son geste selon ce qu'il a à dire (dessinés dans hibou.js). Absent : neutre.
const JEU_DU_MOMENT = {
  salleVide: ['endormi'],
  arrivee: ['neutre', 'saluer'],
  deconnexion: ['triste', 'chercher'],
  roue: ['surpris', 'sursaut'],
  explication: ['neutre', 'montrer'],
  podium: ['ravi', 'sauter'],
  plateau: ['fier', 'montrer'],
  dernier: ['sournois', 'ricaner'],
  accessoire: ['ravi', 'applaudir'],
  ceremonie: ['ravi', 'applaudir'],
  nouveauLeader: ['surpris', 'sursaut'],
  remontee: ['fier', 'applaudir'],
  serie: ['fier', 'hausser'],
  serieRatee: ['sournois', 'ricaner'],
  tousRates: ['blase', 'soupirer'],
  tousJustes: ['ravi', 'applaudir'],
  serre: ['surpris', 'sursaut'],
  echappee: ['blase', 'hausser'],
  derniereManche: ['sournois', 'montrer'],
  pause: ['endormi'],
  villageCartes: ['sournois', 'montrer'],
  villageNuit: ['endormi'],
  villageRonde: ['sournois', 'chercher'],
  villageMort: ['triste', 'soupirer'],
  villageCalme: ['ravi', 'applaudir'],
  villageChasseur: ['surpris', 'sursaut'],
  villageTir: ['surpris', 'sursaut'],
  villageDebat: ['neutre', 'montrer'],
  villageVote: ['sournois', 'montrer'],
  villageCondamne: ['blase', 'hausser'],
  villageGrace: ['blase', 'soupirer'],
  villageBouffon: ['sournois', 'ricaner'],
  villageVictoire: ['ravi', 'sauter'],
  villageLoups: ['sournois', 'ricaner'],
  villageDesert: ['triste', 'chercher'],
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
  // Au Village endormi, il mène le jeu : discret, il raconte quand même.
  const parle = (salle.animateur === 'bavard' || (salle.animateur === 'discret' && moment.startsWith('village'))) && repliques?.moments[moment];
  emplacement.hidden = !parle;
  if (!parle) return;
  const replique = choisirReplique(moment, cle, valeurs);
  if (replique.nouvelle || !emplacement.firstChild) {
    emplacement.innerHTML = `${hibouSvg(...(JEU_DU_MOMENT[moment] ?? []))}<p></p>`;
  }
  if (replique.nouvelle) {
    replique.lue();
    faireBougerLeBec(emplacement.querySelector('.hibou'), dureeDeParole(replique.texte));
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
  // Avec sa vraie voix, le bec s'arrête quand il se tait.
  parole.onstart = () => hibouxVisibles().forEach((hibou) => faireBougerLeBec(hibou, 15000));
  parole.onend = () => {
    baisserMusique(false);
    hibouxVisibles().forEach((hibou) => faireBougerLeBec(hibou, 0));
  };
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
