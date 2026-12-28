// Ce qui précède un jeu : la roue, l'explication et « Prêt ! », et la soirée en un bouton.
// Le serveur tire et mesure le temps ; la TV ne fait qu'animer.

import { journaliser } from './journal.js';
import { modes } from './modes/index.js';
import { melanger } from './modes/commun.js';
import {
  avancerAnnonce, demarrerPartie, modeDisponible, nouvelleAventure, peutLancer, peutRejouer,
} from './salles.js';

export const DUREE_ROUE_MS = 5500;
const DUREE_EXPLICATION_MS = 20000;
const QUARTIERS_MAX = 6;
export const DUREES_SOIREE = { courte: 5, normale: 9, longue: 15 };

// L'hôte peut préparer un jeu en salle d'attente (format validé) ou au tableau.
const peutPreparer = (salle) => (salle.etat === 'lobby' && salle.formatValide) || salle.etat === 'tableau';

function ouvrirAnnonce(salle, etape, { quartiers = [], parRoue = false } = {}) {
  salle.annonce = {
    etape,
    numero: (salle.numeroAnnonce = (salle.numeroAnnonce ?? 0) + 1),
    quartiers,
    parRoue,
    explication: !salle.modesExpliques.includes(salle.mode),
    prets: [],
    retour: salle.etat === 'annonce' ? salle.annonce.retour : salle.etat,
    finA: Date.now() + (etape === 'roue' ? DUREE_ROUE_MS : DUREE_EXPLICATION_MS),
  };
  salle.etat = 'annonce';
}

// Jeu choisi à la main : l'explication s'il est nouveau dans la salle, sinon il démarre.
export function lancerAvecAnnonce(salle) {
  if (salle.etat === 'grandGagnant') {
    if (!peutRejouer(salle)) return false;
    nouvelleAventure(salle);
    salle.etat = 'tableau';
  }
  if (!peutLancer(salle) && !peutRejouer(salle)) return false;
  if (salle.modesExpliques.includes(salle.mode)) demarrerPartie(salle);
  else ouvrirAnnonce(salle, 'explication');
  return true;
}

// Les jeux que la roue peut tirer : jouables, non décochés, pas encore joués.
// Quand tous l'ont été, on repart pour un tour.
export function candidatsRoue(salle) {
  const jouables = Object.values(modes)
    .filter((mode) => modeDisponible(salle, mode) && !salle.roue.exclus.includes(mode.id))
    .map((mode) => mode.id);
  const neufs = jouables.filter((id) => !salle.roue.joues.includes(id));
  if (neufs.length === 0 && jouables.length > 0) {
    salle.roue.joues = [];
    return jouables;
  }
  return neufs;
}

function tirer(salle, candidats) {
  const [tire, ...autres] = melanger(candidats);
  // Les quartiers se complètent avec d'autres jeux, même déjà joués : la roue reste fournie.
  const decor = melanger(Object.keys(modes).filter((id) => id !== tire && !autres.includes(id)));
  salle.mode = tire;
  ouvrirAnnonce(salle, 'roue', {
    quartiers: melanger([tire, ...[...autres, ...decor].slice(0, QUARTIERS_MAX - 1)]),
    parRoue: true,
  });
  journaliser(salle.code, `la roue tire ${tire}`);
}

export function tournerRoue(salle) {
  if (!peutPreparer(salle)) return false;
  const candidats = candidatsRoue(salle);
  if (candidats.length === 0) return false;
  tirer(salle, candidats);
  return true;
}

// « Autre jeu » : une fois par aventure, tant que le jeu n'a pas démarré.
export function relancerRoue(salle) {
  if (salle.etat !== 'annonce' || !salle.annonce.parRoue || salle.roue.refusUtilise) return false;
  const candidats = candidatsRoue(salle).filter((id) => id !== salle.mode);
  if (candidats.length === 0) return false;
  salle.roue.refusUtilise = true;
  tirer(salle, candidats);
  return true;
}

export function basculerExclusion(salle, id) {
  if (!Object.hasOwn(modes, id) || salle.etat === 'partie') return false;
  const { exclus } = salle.roue;
  salle.roue.exclus = exclus.includes(id) ? exclus.filter((autre) => autre !== id) : [...exclus, id];
  return true;
}

export function marquerPret(salle, joueurId) {
  if (salle.etat !== 'annonce' || salle.annonce.etape !== 'explication') return false;
  if (salle.annonce.prets.includes(joueurId)) return false;
  salle.annonce.prets.push(joueurId);
  verifierPrets(salle);
  return true;
}

// Tous les connectés sont prêts : le jeu démarre sans attendre.
export function verifierPrets(salle) {
  if (salle.etat !== 'annonce' || salle.annonce.etape !== 'explication') return;
  const connectes = salle.joueurs.filter((joueur) => joueur.connecte);
  if (connectes.length > 0 && connectes.every((joueur) => salle.annonce.prets.includes(joueur.id))) {
    avancerAnnonce(salle);
  }
}

// Longueur de chaque jeu : la plus courte, celle du milieu ou la plus longue de ses options.
function reglerLongueurs(salle, rang) {
  for (const mode of Object.values(modes)) {
    const vue = mode.vueReglages?.(salle);
    const longueurs = vue?.options?.longueurs;
    if (!longueurs) continue;
    const choix = longueurs[Math.round((longueurs.length - 1) * rang)];
    const reglages = mode.validerReglages({ ...vue.valeurs, longueur: choix.id });
    if (reglages) salle.reglagesMode[mode.id] = reglages;
  }
}

// Un seul bouton : format et longueur des jeux, puis la roue.
export function lancerSoiree(salle, donnees) {
  const duree = donnees?.duree;
  if (salle.etat !== 'lobby' || salle.formatValide || !Object.hasOwn(DUREES_SOIREE, duree)) return false;
  salle.format = { type: 'aventure', objectif: DUREES_SOIREE[duree] };
  salle.formatValide = true;
  reglerLongueurs(salle, Object.keys(DUREES_SOIREE).indexOf(duree) / 2);
  tournerRoue(salle);
  return true;
}
