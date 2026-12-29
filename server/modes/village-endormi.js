// Mode Le village endormi (docs/modes/village-endormi.md) : rôles cachés, nuits et jours.
//
// La nuit, rien ne doit trahir qui agit : tous les joueurs en vie ont le même écran, la même
// grille à toucher et le même temps, en deux moments. Même la sorcière morte a son moment.
import {
  classement as classementCommun, listerAttendus, melanger, passerAuPodium, phaseEnCours, rangDe, tempsRestantMs, tousOntRepondu,
} from './commun.js';
import { carteDe, lireCartes, lireComposition, maximumDe, proposerComposition, raisonDuRefus, totalDe } from './village-composition.js';

export const id = 'village-endormi';
export const nom = 'Le village endormi';
export const regleCourte = 'Des loups se cachent parmi vous. La nuit, ils choisissent. Le jour, vous votez.';
export const joueursMin = 5;
export { decalerHeures } from './commun.js';

const s = (secondes) => secondes * 1000;
export const DUREES = {
  distribution: s(40), nuit1: s(30), nuit2: s(25), annonce: s(11), chasseur: s(25), vote: s(35), fin: s(25),
};
// Quand tout le monde a touché : le temps de corriger un doigt maladroit.
export const REPENTIR_MS = 3000;
const DEBATS = [60, 90, 150];

export const POINTS = { village: 1000, loups: 1500, bouffon: 1500, survie: 200, soupcon: 50, soupconMax: 300 };

// ---------- Réglages de l'hôte ----------

// cartes : null, le serveur s'en occupe. refus : la dernière composition injouable envoyée.
export const reglagesParDefaut = () => ({ debat: 90, cartes: null });

const lire = (salle) => salle.reglagesMode?.[id] ?? reglagesParDefaut();
const nombreDeJoueurs = (salle) => listerAttendus({ joueurs: salle.joueurs ?? [] }).length;

export function validerReglages(donnees, salle = null) {
  const { debat, cartes = null } = donnees ?? {};
  if (!DEBATS.includes(debat)) return null;
  if (cartes === null) return { debat, cartes: null };
  const composition = lireComposition(cartes);
  if (!composition) return null;
  const joueurs = salle ? nombreDeJoueurs(salle) : totalDe(composition);
  const raison = raisonDuRefus(composition, joueurs);
  // Refusée : l'ancienne composition reste, et l'hôte voit pourquoi.
  return raison ? { debat, cartes: salle ? lire(salle).cartes : null, refus: { cartes: composition, raison } } : { debat, cartes: composition };
}

// Celle de l'hôte si elle se joue encore à ce nombre de joueurs, sinon celle du serveur.
export function compositionPour(salle, joueurs) {
  const { cartes } = lire(salle);
  if (cartes && !raisonDuRefus(cartes, joueurs)) return { cartes, choisie: true, adaptee: false };
  return { cartes: proposerComposition(joueurs), choisie: false, adaptee: cartes !== null };
}

export function vueReglages(salle) {
  const reglages = lire(salle);
  const joueurs = nombreDeJoueurs(salle);
  const { cartes, choisie, adaptee } = compositionPour(salle, joueurs);
  return {
    titre: 'Cartes et débats',
    valeurs: { debat: reglages.debat, cartes: reglages.cartes },
    resume: `${choisie ? 'Cartes choisies' : 'Cartes automatiques'} · débats de ${reglages.debat} s`,
    options: { debats: DEBATS.map((debat) => ({ id: debat, libelle: `${debat} s` })) },
    composition: {
      joueurs, cartes, choisie, adaptee, proposition: proposerComposition(joueurs), refus: reglages.refus ?? null,
      roles: lireCartes().map(({ id: role, nom: libelle }) => ({ id: role, nom: libelle, maximum: maximumDe(role) })),
    },
  };
}

// ---------- Règles pures ----------

export function distribuer(participants, composition) {
  const paquet = melanger(Object.entries(composition).flatMap(([role, nombre]) => Array(nombre).fill(role)));
  return Object.fromEntries(participants.map((joueurId, i) => [joueurId, paquet[i]]));
}

// 'village', 'loups', 'personne', ou null si la partie continue.
export function vainqueur(roles, elimines) {
  const restants = Object.keys(roles).filter((joueurId) => !elimines.includes(joueurId));
  const loups = restants.filter((joueurId) => roles[joueurId] === 'loup').length;
  if (restants.length === 0) return 'personne';
  if (loups === 0) return 'village';
  return loups * 2 >= restants.length ? 'loups' : null;
}

// Les plus désignés : plusieurs en cas d'égalité, personne si nul n'a choisi. null compte comme
// une voix pour « personne ».
export function lesPlusDesignes(choix) {
  const voix = new Map();
  for (const cible of choix) voix.set(cible, (voix.get(cible) ?? 0) + 1);
  const maximum = Math.max(...voix.values());
  return [...voix.keys()].filter((cible) => voix.get(cible) === maximum);
}

// La proie de la meute. À égalité, le hasard tranche pour elle.
export const choisirProie = (choix) => melanger(lesPlusDesignes(choix.filter(Boolean)))[0] ?? null;

// Qui ne se réveille pas. Le garde et la fiole de vie protègent des loups, pas du poison.
export function mortsDeLaNuit({ proie, protege, sauvee, poison }) {
  const devoree = proie && proie !== protege && !sauvee ? proie : null;
  return [...new Set([devoree, poison].filter(Boolean))];
}

export function pointsDe({ role, vivant, gagnant, soupcons, parieGagne }) {
  const { camp } = carteDe(role);
  if (camp === 'bouffon') return parieGagne ? POINTS.bouffon : 0;
  const flair = camp === 'village' ? Math.min(POINTS.soupconMax, soupcons * POINTS.soupcon) : 0;
  return flair + (camp === gagnant ? POINTS[camp] + (vivant ? POINTS.survie : 0) : 0);
}

// ---------- Déroulé ----------

export function demarrerPartie(salle) {
  for (const joueur of salle.joueurs) joueur.score = 0;
  const participants = listerAttendus(salle);
  const { cartes, adaptee } = compositionPour(salle, participants.length);
  salle.etatMode = {
    etape: 0,
    nuit: 0,
    participants,
    composition: cartes,
    adaptee,
    roles: distribuer(participants, cartes),
    elimines: [],
    fioles: { vie: true, mort: true },
    visions: [],
    soupcons: {},
    protege: null,
    parieGagne: false,
    evenement: null,
    gagnant: null,
    gains: {},
  };
  ouvrir(salle, 'distribution');
}

const vivantsDe = ({ participants, elimines }) => participants.filter((joueurId) => !elimines.includes(joueurId));
const enVie = (etatMode, joueurId) => vivantsDe(etatMode).includes(joueurId);
const avecRole = (etatMode, role) => vivantsDe(etatMode).filter((joueurId) => etatMode.roles[joueurId] === role);

function ouvrir(salle, phase, attendus = null) {
  const { etatMode } = salle;
  const maintenantA = Date.now();
  Object.assign(etatMode, {
    phase,
    etape: etatMode.etape + 1,
    debutPhaseA: maintenantA,
    finA: maintenantA + (phase === 'debat' ? s(lire(salle).debat) : DUREES[phase]),
    // Tous les vivants peuvent agir, même revenus en route. Seuls les connectés font attendre.
    attendus: attendus ?? vivantsDe(etatMode),
    reponses: {},
  });
}

function tomberLaNuit(salle) {
  const { etatMode } = salle;
  Object.assign(etatMode, { nuit: etatMode.nuit + 1, protegeAvant: etatMode.protege, protege: null, proie: null, sauvee: false, poison: null });
  ouvrir(salle, 'nuit1');
}

const cibleDe = ({ reponses }, joueurId) => reponses[joueurId]?.cible ?? null;

// Un soupçon juste du camp du village rapporte un peu, à la fin.
function noterSoupcons(etatMode, joueurs) {
  for (const joueurId of joueurs) {
    if (etatMode.roles[cibleDe(etatMode, joueurId)] === 'loup') etatMode.soupcons[joueurId] = (etatMode.soupcons[joueurId] ?? 0) + 1;
  }
}

function finirPremierMoment(salle) {
  const { etatMode } = salle;
  const { roles } = etatMode;
  etatMode.proie = choisirProie(avecRole(etatMode, 'loup').map((joueurId) => cibleDe(etatMode, joueurId)));
  etatMode.protege = avecRole(etatMode, 'garde').map((joueurId) => cibleDe(etatMode, joueurId))[0] ?? null;
  for (const joueurId of avecRole(etatMode, 'voyante')) {
    const cible = cibleDe(etatMode, joueurId);
    if (cible) etatMode.visions.push({ id: cible, loup: roles[cible] === 'loup', nuit: etatMode.nuit });
  }
  noterSoupcons(etatMode, vivantsDe(etatMode).filter((joueurId) => !AGIT_EN_PREMIER.includes(roles[joueurId])));
  ouvrir(salle, 'nuit2');
}

function finirDeuxiemeMoment(salle) {
  const { etatMode } = salle;
  for (const joueurId of avecRole(etatMode, 'sorciere')) {
    const cible = cibleDe(etatMode, joueurId);
    if (cible && cible === etatMode.proie && etatMode.fioles.vie) Object.assign(etatMode, { sauvee: true, fioles: { ...etatMode.fioles, vie: false } });
    else if (cible) Object.assign(etatMode, { poison: cible, fioles: { ...etatMode.fioles, mort: false } });
  }
  noterSoupcons(etatMode, vivantsDe(etatMode).filter((joueurId) => !['loup', 'sorciere'].includes(etatMode.roles[joueurId])));
  annoncer(salle, 'aube', mortsDeLaNuit(etatMode), 'debat');
}

// Un événement montré à tous : l'aube, le verdict du vote ou le tir du chasseur. suite : la phase
// qui vient après, si personne n'a gagné.
function annoncer(salle, type, morts, suite, details = {}) {
  const { etatMode } = salle;
  const neufs = morts.filter((joueurId) => enVie(etatMode, joueurId));
  etatMode.elimines.push(...neufs);
  etatMode.evenement = {
    type, morts: neufs, suite, ...details, chasseur: neufs.find((joueurId) => etatMode.roles[joueurId] === 'chasseur') ?? null,
  };
  ouvrir(salle, 'annonce', []);
}

function apresAnnonce(salle) {
  const { etatMode } = salle;
  const { chasseur, suite } = etatMode.evenement;
  const tireur = salle.joueurs.find((joueur) => joueur.id === chasseur);
  if (tireur?.connecte && vivantsDe(etatMode).length) return ouvrir(salle, 'chasseur', [chasseur]);
  poursuivre(salle, suite);
}

function poursuivre(salle, suite) {
  const { roles, elimines } = salle.etatMode;
  const gagnant = vainqueur(roles, elimines);
  if (gagnant) finir(salle, gagnant);
  else if (suite === 'debat') ouvrir(salle, 'debat');
  else tomberLaNuit(salle);
}

function tirer(salle) {
  const { evenement, reponses } = salle.etatMode;
  const cible = reponses[evenement.chasseur]?.cible ?? null;
  annoncer(salle, 'tir', cible ? [cible] : [], evenement.suite, { tireur: evenement.chasseur });
}

function finirVote(salle) {
  const { etatMode } = salle;
  const votes = Object.entries(etatMode.reponses).map(([votant, { cible }]) => ({ votant, cible }));
  const designes = lesPlusDesignes(votes.map(({ cible }) => cible));
  // Égalité, ou « Personne » en tête : le village ne condamne personne.
  const condamne = designes.length === 1 ? designes[0] : null;
  if (etatMode.roles[condamne] === 'bouffon') etatMode.parieGagne = true;
  annoncer(salle, 'verdict', condamne ? [condamne] : [], 'nuit', { votes, exAequo: designes.length > 1 });
}

function finir(salle, gagnant) {
  const { etatMode } = salle;
  const { roles, soupcons, parieGagne } = etatMode;
  etatMode.gagnant = gagnant;
  for (const joueurId of etatMode.participants) {
    etatMode.gains[joueurId] = pointsDe({
      role: roles[joueurId], vivant: enVie(etatMode, joueurId), gagnant, soupcons: soupcons[joueurId] ?? 0, parieGagne,
    });
  }
  for (const joueur of salle.joueurs) if (!joueur.exclu) joueur.score += etatMode.gains[joueur.id] ?? 0;
  ouvrir(salle, 'fin', []);
}

// ---------- Contrat du mode ----------

const AGIT_EN_PREMIER = ['loup', 'voyante', 'garde'];

// Ceux que ce joueur ne peut pas désigner maintenant. Son écran ne les grise pas : un voisin
// verrait qu'il n'est pas un simple villageois.
function interditsPour(etatMode, joueurId) {
  const { phase, roles, protegeAvant, proie, fioles } = etatMode;
  const role = roles[joueurId];
  if (phase === 'nuit1' && role === 'loup') return avecRole(etatMode, 'loup');
  if (phase === 'nuit1' && role === 'garde') return [protegeAvant].filter(Boolean);
  if (phase === 'nuit2' && role === 'sorciere') return vivantsDe(etatMode).filter((cible) => !(cible === proie && fioles.vie) && !fioles.mort);
  return phase === 'chasseur' ? [] : [joueurId];
}

// { vu } en distribution, { pret } en débat, { cible: id ou null } ailleurs : on peut changer
// d'avis jusqu'à la fin de l'étape.
export function enregistrerReponse(salle, joueurId, contenu) {
  const phase = phaseEnCours(salle);
  const { etatMode } = salle;
  if (!etatMode.attendus?.includes(joueurId) || typeof contenu !== 'object' || contenu === null) return false;
  const reponse = { recuA: Date.now() };
  if (phase === 'distribution' || phase === 'debat') {
    const attendu = phase === 'debat' ? 'pret' : 'vu';
    if (contenu[attendu] !== true || etatMode.reponses[joueurId]) return false;
  } else {
    const { cible } = contenu;
    if (cible !== null && (!enVie(etatMode, cible) || interditsPour(etatMode, joueurId).includes(cible))) return false;
    reponse.cible = cible;
  }
  etatMode.reponses[joueurId] = reponse;
  return true;
}

export function verifierFinAnticipee(salle) {
  const phase = phaseEnCours(salle);
  if (!['distribution', 'nuit1', 'nuit2', 'debat', 'vote', 'chasseur'].includes(phase) || !tousOntRepondu(salle)) return;
  if (phase === 'debat') ouvrir(salle, 'vote');
  else salle.etatMode.finA = Math.min(salle.etatMode.finA, Date.now() + REPENTIR_MS);
}

// L'hôte a exclu ce joueur : il quitte le village, sa carte est montrée, et son camp peut avoir perdu.
export function exclure(salle, joueurId) {
  const { etatMode } = salle;
  if (etatMode.phase === 'fin' || !enVie(etatMode, joueurId)) return;
  etatMode.elimines.push(joueurId);
  delete etatMode.reponses[joueurId];
  for (const [votant, { cible }] of Object.entries(etatMode.reponses)) if (cible === joueurId) delete etatMode.reponses[votant];
  if (etatMode.proie === joueurId) etatMode.proie = null;
  // Pendant une annonce ou le tir du chasseur, la suite vérifiera elle-même qui a gagné.
  if (['annonce', 'chasseur'].includes(etatMode.phase)) return;
  const gagnant = vainqueur(etatMode.roles, etatMode.elimines);
  if (gagnant) finir(salle, gagnant);
}

// Ce que l'hôte peut abréger. Jamais la distribution, une nuit ou un vote : chacun doit pouvoir agir.
const ACTIONS_HOTE = { annonce: 'Suivant', debat: 'Passer au vote', fin: 'Suivant' };

export function suivant(salle) {
  if (!ACTIONS_HOTE[phaseEnCours(salle)]) return false;
  avancer(salle);
  return true;
}

export function echeance(salle) {
  return phaseEnCours(salle) ? salle.etatMode.finA : null;
}

const SUITES = {
  distribution: tomberLaNuit,
  nuit1: finirPremierMoment,
  nuit2: finirDeuxiemeMoment,
  annonce: apresAnnonce,
  chasseur: tirer,
  debat: (salle) => ouvrir(salle, 'vote'),
  vote: finirVote,
  fin: passerAuPodium,
};

export function avancer(salle) {
  SUITES[phaseEnCours(salle)]?.(salle);
}

const pointsGagnes = (salle, joueurId) => (phaseEnCours(salle) === 'fin' ? salle.etatMode.gains[joueurId] ?? 0 : 0);

export function classement(salle) {
  return classementCommun(salle, pointsGagnes);
}

// ---------- Vue de la TV : jamais le rôle d'un joueur en vie ----------

export function vueTv(salle) {
  const phase = phaseEnCours(salle);
  if (!phase) return salle.etat === 'podium' ? { classement: classement(salle) } : {};
  const { etatMode } = salle;
  const { etape, nuit, composition, roles, elimines } = etatMode;
  return {
    // Un écran de TV par ambiance ; moment dit où on en est.
    phase: { nuit1: 'nuit', nuit2: 'nuit', distribution: 'distribution', fin: 'fin' }[phase] ?? 'jour',
    moment: phase,
    numero: etape,
    nuit,
    composition: lireCartes().filter(({ id: role }) => composition[role]).map(({ id: role, nom: libelle }) => ({ role, nom: libelle, nombre: composition[role] })),
    vivants: vivantsDe(etatMode),
    morts: elimines.map((joueurId) => ({ id: joueurId, role: roles[joueurId], nom: carteDe(roles[joueurId]).nom })),
    tempsRestantMs: tempsRestantMs(salle, echeance),
    ...VUES_TV[phase]?.(salle),
  };
}

const VUES_TV = {
  distribution: ({ etatMode }) => ({ ontVu: Object.keys(etatMode.reponses), adaptee: etatMode.adaptee }),
  annonce: ({ etatMode }) => {
    const { type, morts, votes = [], exAequo = false, tireur = null } = etatMode.evenement;
    const bouffon = type === 'verdict' && etatMode.roles[morts[0]] === 'bouffon';
    return { evenement: { type, morts, votes, exAequo, tireur, bouffon } };
  },
  chasseur: ({ etatMode }) => ({ tireur: etatMode.evenement.chasseur }),
  debat: ({ etatMode }) => ({ prets: Object.keys(etatMode.reponses) }),
  vote: ({ etatMode }) => ({ ontVote: Object.keys(etatMode.reponses) }),
  fin: (salle) => {
    const { gagnant, roles, parieGagne, participants } = salle.etatMode;
    return {
      gagnant,
      parieGagne,
      cartes: participants.map((joueurId) => ({ id: joueurId, role: roles[joueurId], nom: carteDe(roles[joueurId]).nom })),
      classement: classement(salle),
    };
  },
};

// ---------- Vues des téléphones ----------

const pseudoDe = (salle, joueurId) => salle.joueurs.find((joueur) => joueur.id === joueurId)?.pseudo ?? 'Quelqu\'un';

// Sa propre carte, avec ce que son rôle sait déjà.
function maCarte(salle, joueurId) {
  const { etatMode } = salle;
  const role = etatMode.roles[joueurId];
  const { nom: libelle, camp, regle } = carteDe(role);
  const noms = (ids) => ids.map((autre) => pseudoDe(salle, autre)).join(', ');
  const memo = [];
  if (role === 'loup') {
    const meute = etatMode.participants.filter((autre) => autre !== joueurId && etatMode.roles[autre] === 'loup');
    memo.push(meute.length ? `Ta meute : ${noms(meute)}` : 'Tu es le seul loup.');
  }
  if (role === 'voyante') memo.push(...etatMode.visions.map((vision) => `${pseudoDe(salle, vision.id)} : ${vision.loup ? 'loup' : 'pas loup'}`));
  if (role === 'sorciere') memo.push(`Fiole de vie : ${etatMode.fioles.vie ? 'pleine' : 'vide'}`, `Fiole de poison : ${etatMode.fioles.mort ? 'pleine' : 'vide'}`);
  return { role, nom: libelle, camp, regle, memo };
}

const SOUPCON = { consigne: 'Qui te semble louche ?', choisi: (qui) => `Tu soupçonnes ${qui}.` };

// Le premier moment de la nuit. Chaque rôle a une consigne aussi courte que les autres.
const PREMIER_MOMENT = {
  loup: { consigne: 'Votre proie, cette nuit ?', choisi: (qui) => `Tu désignes ${qui}.` },
  voyante: { consigne: 'Qui veux-tu percer à jour ?', choisi: (qui) => `Tu observes ${qui}.` },
  garde: { consigne: 'Qui protèges-tu cette nuit ?', choisi: (qui) => `Tu protèges ${qui}.` },
};

function deuxiemeMoment(salle, joueurId) {
  const { nuit, proie, fioles, protege, visions, roles } = salle.etatMode;
  const role = roles[joueurId];
  if (role === 'loup') return { info: proie ? `La proie : ${pseudoDe(salle, proie)}.` : 'Pas de proie cette nuit.', consigne: 'Fais semblant : touche un nom.', choisi: () => 'Parfait. Personne n\'a rien vu.' };
  if (role === 'sorciere') return momentDeLaSorciere(salle, proie, fioles);
  const vision = visions.find((celle) => celle.nuit === nuit);
  const infos = {
    voyante: vision ? `${pseudoDe(salle, vision.id)} : ${vision.loup ? 'c\'est un loup !' : 'pas un loup.'}` : 'Tu n\'as rien vu.',
    garde: protege ? `Tu veilles sur ${pseudoDe(salle, protege)}.` : 'Tu ne protèges personne.',
  };
  return { ...SOUPCON, info: infos[role] ?? 'La nuit est longue.', consigne: 'Et qui d\'autre est louche ?' };
}

function momentDeLaSorciere(salle, proie, { vie, mort }) {
  const qui = proie && pseudoDe(salle, proie);
  let info = 'Tes fioles sont vides.';
  if (vie) info = proie ? `Les loups ont choisi ${qui}.` : 'Les loups n\'ont choisi personne.';
  else if (mort) info = 'Il te reste le poison.';
  let consigne = 'Fais semblant : touche « Personne ».';
  if (vie && proie) consigne = mort ? `${qui} : sauver. Un autre : poison.` : `Touche ${qui} pour sauver.`;
  else if (mort) consigne = 'Qui veux-tu empoisonner ?';
  return { info, consigne, choisi: (nomCible, cible) => (cible === proie && vie ? `Tu sauves ${nomCible}.` : `Tu empoisonnes ${nomCible}.`) };
}

function vueNuit(salle, joueurId) {
  const { etatMode } = salle;
  const { phase, roles, reponses } = etatMode;
  const moment = phase === 'nuit1' ? { ...(PREMIER_MOMENT[roles[joueurId]] ?? SOUPCON), info: 'Le village dort.' } : deuxiemeMoment(salle, joueurId);
  const reponse = reponses[joueurId];
  const cible = reponse?.cible ?? null;
  // Un loup voit ce que sa meute désigne.
  const meute = phase === 'nuit1' && roles[joueurId] === 'loup' ? avecRole(etatMode, 'loup').filter((autre) => autre !== joueurId) : [];
  return {
    ecran: 'nuit',
    info: moment.info,
    consigne: moment.consigne,
    confirmation: !reponse ? '' : cible ? moment.choisi(pseudoDe(salle, cible), cible) : 'Personne, donc.',
    ...vueGrille(salle, joueurId, vivantsDe(etatMode)),
    marques: meute.filter((autre) => reponses[autre]?.cible).map((autre) => ({ id: reponses[autre].cible, couleur: salle.joueurs.find((joueur) => joueur.id === autre).couleur })),
  };
}

// La grille à toucher : les mêmes cases pour tous.
function vueGrille(salle, joueurId, cibles) {
  const { etatMode } = salle;
  return {
    joueurs: salle.joueurs.filter((joueur) => cibles.includes(joueur.id)).map(({ id: autre, pseudo, couleur }) => ({ id: autre, pseudo: autre === joueurId ? `${pseudo} (toi)` : pseudo, couleur })),
    interdits: interditsPour(etatMode, joueurId),
    choix: etatMode.reponses[joueurId] ? etatMode.reponses[joueurId].cible ?? 'personne' : null,
  };
}

function texteEvenement(salle) {
  const { evenement, roles } = salle.etatMode;
  const { type, morts, tireur } = evenement;
  const noms = morts.map((joueurId) => `${pseudoDe(salle, joueurId)} (${carteDe(roles[joueurId]).nom})`).join(' et ');
  if (type === 'aube') return morts.length ? `Éliminé cette nuit : ${noms}.` : 'Tout le monde s\'est réveillé.';
  if (type === 'tir') return morts.length ? `${pseudoDe(salle, tireur)} emporte ${noms}.` : `${pseudoDe(salle, tireur)} n'a visé personne.`;
  return morts.length ? `Le village élimine ${noms}.` : 'Le village n\'élimine personne.';
}

export function vueJoueur(salle, joueur) {
  const { etatMode } = salle;
  const phase = phaseEnCours(salle);
  if (!phase) return { ecran: salle.etat };
  const actionHote = joueur.id === salle.hoteId ? ACTIONS_HOTE[phase] ?? null : null;
  const commun = { numero: etatMode.etape, nuit: etatMode.nuit, actionHote, texte: PHRASES[phase] ?? '' };
  if (phase === 'annonce') commun.texte = texteEvenement(salle);
  if (!etatMode.participants.includes(joueur.id)) return { ...commun, ecran: 'spectateur' };
  if (phase === 'fin') return { ...commun, ...vueFin(salle, joueur) };
  // Le chasseur éliminé agit encore une fois : c'est son pouvoir.
  if (phase === 'chasseur' && etatMode.attendus.includes(joueur.id)) return { ...commun, ecran: 'viser', ...vueGrille(salle, joueur.id, vivantsDe(etatMode)) };
  const carte = maCarte(salle, joueur.id);
  if (!enVie(etatMode, joueur.id)) return { ...commun, ecran: 'elimine', cartes: cartesEnJeu(salle) };
  if (phase === 'nuit1' || phase === 'nuit2') return { ...commun, ...vueNuit(salle, joueur.id) };
  if (phase === 'vote') return { ...commun, ecran: 'voter', ...vueGrille(salle, joueur.id, vivantsDe(etatMode)) };
  if (phase === 'distribution') return { ...commun, ecran: 'carte', carte, vue: Boolean(etatMode.reponses[joueur.id]) };
  if (phase === 'debat') return { ...commun, ecran: 'debattre', carte, pret: Boolean(etatMode.reponses[joueur.id]) };
  return { ...commun, ecran: 'ecouter', carte };
}

const PHRASES = {
  distribution: 'Les cartes arrivent.', nuit1: 'Le village dort.', nuit2: 'Le village dort.',
  chasseur: 'Le chasseur vise.', debat: 'Le village débat.', vote: 'Le village vote.', fin: 'La partie est finie.',
};

// Un éliminé ne peut plus rien changer : il a le droit de savoir. Rien ne s'affiche sans appui maintenu.
const cartesEnJeu = (salle) => vivantsDe(salle.etatMode).map((joueurId) => ({ pseudo: pseudoDe(salle, joueurId), nom: carteDe(salle.etatMode.roles[joueurId]).nom }));

function vueFin(salle, joueur) {
  const { gagnant, roles, gains, parieGagne } = salle.etatMode;
  const { camp } = carteDe(roles[joueur.id]);
  return {
    ecran: 'resultat', gagnant, gagne: camp === 'bouffon' ? parieGagne : camp === gagnant, role: roles[joueur.id], nomRole: carteDe(roles[joueur.id]).nom, points: gains[joueur.id], rang: rangDe(salle, joueur),
  };
}
