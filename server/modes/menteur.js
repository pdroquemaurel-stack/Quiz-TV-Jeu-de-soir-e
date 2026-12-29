// Mode Menteur (docs/modes/menteur.md), le jeu de dés aussi appelé Perudo : chacun cache ses dés,
// on enchérit sur l'ensemble, et quelqu'un finit par crier « Menteur ! ».
import {
  classement as classementCommun, creerOptions, echeanceDePhase, listerAttendus, melanger,
  participe, passerAuPodium, phaseEnCours, rangDe, tempsRestantMs,
} from './commun.js';

export const id = 'menteur';
export const nom = 'Menteur';
export const regleCourte = 'Des dés cachés, des promesses intenables. Comme une campagne électorale, en plus court.';
export const joueursMin = 2;
// Reprise après une pause de l'hôte : toutes les heures de etatMode avancent d'autant.
export { decalerHeures } from './commun.js';

export const DUREE_REVELATION_MS = 11000;
export const POINTS_DEFI = 300;
export const POINTS_PAR_DE = 200;

// Longueur : les dés de chacun au départ.
const options = creerOptions(id, { longueurs: [3, 4, 5], unite: ['dé par joueur', 'dés par joueur'], temps: [20, 30, 45] });
export const { validerReglages, vueReglages, reglagesParDefaut } = options;

// ---------- Règles pures ----------

// La plus petite quantité qu'on peut annoncer pour une valeur après une enchère, ou null.
// Les 1 (pacos) sont des jokers : ils valent double, d'où le passage à la moitié.
export function quantiteMin(enchere, valeur) {
  if (!enchere) return valeur === 1 ? null : 1;
  const { quantite, valeur: precedente } = enchere;
  if (precedente === 1) return valeur === 1 ? quantite + 1 : quantite * 2 + 1;
  if (valeur === 1) return Math.ceil(quantite / 2);
  return valeur > precedente ? quantite : quantite + 1;
}

export function enchereValide(enchere, { quantite, valeur }, totalDes) {
  if (!Number.isInteger(quantite) || !Number.isInteger(valeur) || valeur < 1 || valeur > 6) return false;
  const min = quantiteMin(enchere, valeur);
  return min !== null && quantite >= min && quantite <= totalDes;
}

// Les dés qui comptent pour une valeur, jokers compris.
export function compterDes(des, valeur) {
  return Object.values(des).flat().filter((de) => de === valeur || de === 1).length;
}

const lancer = (nombre) => Array.from({ length: nombre }, () => 1 + Math.floor(Math.random() * 6)).sort((a, b) => a - b);

// ---------- Déroulé ----------

export function demarrerPartie(salle) {
  for (const joueur of salle.joueurs) joueur.score = 0;
  const { longueur, temps } = options.lire(salle);
  const attendus = melanger(listerAttendus(salle));
  salle.etatMode = {
    attendus,
    dureeTourMs: temps * 1000,
    nbDes: Object.fromEntries(attendus.map((joueurId) => [joueurId, longueur])),
    numero: 0,
    manche: 0,
  };
  ouvrirManche(salle, attendus[0]);
}

const estConnecte = (salle, joueurId) => salle.joueurs.some((joueur) => joueur.id === joueurId && joueur.connecte);
const totalDes = (salle) => Object.values(salle.etatMode.nbDes).reduce((total, nombre) => total + nombre, 0);

function ouvrirManche(salle, premier) {
  const { etatMode } = salle;
  Object.assign(etatMode, {
    phase: 'encheres',
    manche: etatMode.manche + 1,
    des: Object.fromEntries(etatMode.attendus.map((joueurId) => [joueurId, lancer(etatMode.nbDes[joueurId])])),
    enchere: null,
    historique: [],
    bilan: null,
  });
  donnerLaMain(salle, premier);
}

// À joueurId, ou au premier joueur connecté après lui.
function donnerLaMain(salle, joueurId) {
  const { etatMode } = salle;
  const { attendus } = etatMode;
  const depart = Math.max(0, attendus.indexOf(joueurId));
  const ordre = attendus.map((_, i) => attendus[(depart + i) % attendus.length]);
  etatMode.tour = ordre.find((candidat) => estConnecte(salle, candidat)) ?? joueurId;
  etatMode.debutPhaseA = Date.now();
  etatMode.numero += 1;
}

const joueurApres = ({ attendus }, joueurId) => attendus[(attendus.indexOf(joueurId) + 1) % attendus.length];

function encherir(salle, joueurId, { quantite, valeur }) {
  const { etatMode } = salle;
  etatMode.enchere = { joueurId, quantite, valeur };
  etatMode.historique = [...etatMode.historique, etatMode.enchere].slice(-6);
  donnerLaMain(salle, joueurApres(etatMode, joueurId));
}

function crierMenteur(salle, accusateur) {
  const { etatMode } = salle;
  const { enchere, des } = etatMode;
  const nombre = compterDes(des, enchere.valeur);
  const tenue = nombre >= enchere.quantite;
  const perdant = tenue ? accusateur : enchere.joueurId;
  const gagnant = tenue ? enchere.joueurId : accusateur;
  etatMode.nbDes[perdant] -= 1;
  const fin = etatMode.nbDes[perdant] === 0;
  Object.assign(etatMode, { phase: 'revelation', debutPhaseA: Date.now(), bilan: { accusateur, nombre, tenue, perdant, gagnant, fin } });
  for (const joueur of salle.joueurs) joueur.score += pointsGagnes(salle, joueur.id);
}

// Le défi gagné, et à la fin chaque dé restant.
function pointsGagnes(salle, joueurId) {
  const { phase, bilan, nbDes } = salle.etatMode;
  if (phase !== 'revelation') return 0;
  return (joueurId === bilan.gagnant ? POINTS_DEFI : 0) + (bilan.fin ? (nbDes[joueurId] ?? 0) * POINTS_PAR_DE : 0);
}

function mancheSuivante(salle) {
  const { bilan } = salle.etatMode;
  if (bilan.fin || salle.etatMode.plusQuUn) passerAuPodium(salle);
  else ouvrirManche(salle, bilan.perdant);
}

// ---------- Contrat du registre ----------

// { quantite, valeur } pour enchérir, { menteur: true } pour contester. Chacun son tour.
export function enregistrerReponse(salle, joueurId, contenu) {
  const { etatMode } = salle;
  if (phaseEnCours(salle) !== 'encheres' || joueurId !== etatMode.tour || typeof contenu !== 'object' || contenu === null) return false;
  if (contenu.menteur === true) {
    if (!etatMode.enchere) return false;
    crierMenteur(salle, joueurId);
    return true;
  }
  if (!enchereValide(etatMode.enchere, contenu, totalDes(salle))) return false;
  encherir(salle, joueurId, contenu);
  return true;
}

// Le joueur dont c'est le tour s'est déconnecté : au suivant.
export function verifierFinAnticipee(salle) {
  const { etatMode } = salle;
  if (phaseEnCours(salle) !== 'encheres' || estConnecte(salle, etatMode.tour)) return;
  if (etatMode.attendus.some((joueurId) => estConnecte(salle, joueurId))) donnerLaMain(salle, etatMode.tour);
}

// L'hôte a exclu ce joueur : il part avec ses dés. Les enchères en cours ne veulent plus rien
// dire, tout le monde relance.
export function exclure(salle, joueurId) {
  const { etatMode } = salle;
  if (!participe(salle, joueurId)) return;
  const premier = etatMode.tour === joueurId ? joueurApres(etatMode, joueurId) : etatMode.tour;
  etatMode.attendus = etatMode.attendus.filter((autre) => autre !== joueurId);
  delete etatMode.nbDes[joueurId];
  etatMode.plusQuUn = etatMode.attendus.length < 2;
  if (etatMode.phase !== 'encheres') return;
  if (etatMode.plusQuUn) passerAuPodium(salle);
  else ouvrirManche(salle, premier);
}

export function suivant(salle) {
  if (phaseEnCours(salle) !== 'revelation') return false;
  mancheSuivante(salle);
  return true;
}

export function echeance(salle) {
  return echeanceDePhase(salle, { encheres: salle.etatMode.dureeTourMs, revelation: DUREE_REVELATION_MS });
}

// Temps écoulé : qui se tait conteste. S'il n'y a rien à contester, il annonce un modeste « un 2 ».
export function avancer(salle) {
  const { etatMode } = salle;
  if (phaseEnCours(salle) === 'revelation') mancheSuivante(salle);
  else if (etatMode.enchere && etatMode.enchere.joueurId !== etatMode.tour) crierMenteur(salle, etatMode.tour);
  else if (etatMode.enchere) donnerLaMain(salle, etatMode.tour);
  else encherir(salle, etatMode.tour, { quantite: 1, valeur: 2 });
}

export function classement(salle) {
  return classementCommun(salle, pointsGagnes);
}

// ---------- Vues ----------
// Les dés des autres ne partent jamais avant la révélation, pas même à la TV.

function vueCommune(salle) {
  const { phase, numero, manche, tour, enchere, bilan } = salle.etatMode;
  return { phase, numero, manche, tour, enchere, totalDes: totalDes(salle) + (bilan ? 1 : 0), tempsRestantMs: tempsRestantMs(salle, echeance) };
}

export function vueTv(salle) {
  const phase = phaseEnCours(salle);
  if (salle.etat === 'podium') return { classement: classement(salle) };
  if (!phase) return {};
  const { attendus, nbDes, historique, des, bilan } = salle.etatMode;
  const vue = { ...vueCommune(salle), mains: attendus.map((joueurId) => ({ joueurId, nombre: nbDes[joueurId], ...(phase === 'revelation' && { des: des[joueurId] }) })) };
  return phase === 'encheres' ? { ...vue, historique } : { ...vue, bilan };
}

export function vueJoueur(salle, joueur) {
  if (!participe(salle, joueur.id)) return { ecran: 'attente_question' };
  const { phase, tour, enchere, des, nbDes, bilan } = salle.etatMode;
  const pseudoDe = (joueurId) => salle.joueurs.find((autre) => autre.id === joueurId)?.pseudo ?? '?';
  const { tour: _, enchere: __, ...commune } = vueCommune(salle);
  const base = { ...commune, des: des[joueur.id], enchere: enchere && { quantite: enchere.quantite, valeur: enchere.valeur, pseudo: pseudoDe(enchere.joueurId) } };
  if (phase === 'encheres') {
    if (tour !== joueur.id) return { ...base, ecran: 'attendre', tour: pseudoDe(tour) };
    const total = totalDes(salle);
    const minimums = [1, 2, 3, 4, 5, 6].map((valeur) => {
      const min = quantiteMin(enchere, valeur);
      return min !== null && min <= total ? min : null;
    });
    return { ...base, ecran: 'jouer', minimums, peutContester: Boolean(enchere) && enchere.joueurId !== joueur.id };
  }
  return {
    ...base,
    ecran: 'resultat',
    perdu: bilan.perdant === joueur.id,
    gagne: bilan.gagnant === joueur.id,
    perdant: pseudoDe(bilan.perdant),
    fin: bilan.fin,
    reste: nbDes[joueur.id],
    points: pointsGagnes(salle, joueur.id),
    rang: rangDe(salle, joueur),
  };
}
