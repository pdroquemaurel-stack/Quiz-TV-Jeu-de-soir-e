// Mode La rafale (docs/modes/rafale.md) : des mini-défis de quelques secondes à la chaîne.
import {
  classement as classementCommun, creerOptions, echeanceDePhase, listerAttendus, participe,
  passerAuPodium, phaseEnCours, rangDe, tempsRestantMs, tousOntRepondu,
} from './commun.js';
import { TYPES, tirerDefis } from './defis-eclair.js';

export const id = 'rafale';
export const nom = 'La rafale';
export const regleCourte = 'Réflexes, mémoire, calcul : des défis de cinq secondes. L\'excuse de l\'âge est refusée.';
export const joueursMin = 2;
// Reprise après une pause de l'hôte : toutes les heures de etatMode avancent d'autant.
export { decalerHeures } from './commun.js';

export const DUREE_ANNONCE_MS = 3500;
export const DUREE_RESULTAT_MS = 5000;
export const POINTS_PAR_RANG = [500, 400, 320, 260, 210, 170, 140, 120, 110, 100];

const options = creerOptions(id, { longueurs: [8, 12, 20], unite: ['défi', 'défis'], temps: [6, 8, 12] });
export const { reglagesParDefaut, validerReglages, vueReglages } = options;

// Les points de chacun selon sa mesure (la plus petite gagne). Mesures égales : même rang.
export function pointsDesMesures(mesures) {
  const reussies = Object.entries(mesures).filter(([, mesure]) => mesure !== null);
  return Object.fromEntries(reussies.map(([joueurId, mesure]) => {
    const rang = reussies.filter(([, autre]) => autre < mesure).length;
    return [joueurId, POINTS_PAR_RANG[Math.min(rang, POINTS_PAR_RANG.length - 1)]];
  }));
}

export function demarrerPartie(salle) {
  for (const joueur of salle.joueurs) joueur.score = 0;
  const { longueur, temps } = options.lire(salle);
  salle.etatMode = { defis: tirerDefis(longueur), dureeJeuMs: temps * 1000 };
  ouvrirDefi(salle, 0);
}

const defiEnCours = ({ etatMode: { defis, indexDefi } }) => defis[indexDefi];

function ouvrirDefi(salle, index) {
  const { etatMode } = salle;
  if (index >= etatMode.defis.length) {
    passerAuPodium(salle);
    return;
  }
  Object.assign(etatMode, {
    phase: 'annonce', debutPhaseA: Date.now(), indexDefi: index, attendus: listerAttendus(salle), reponses: {}, gains: {},
  });
}

function commencer(salle) {
  const type = TYPES[defiEnCours(salle).type];
  if (type.observer) Object.assign(salle.etatMode, { phase: 'observation', debutPhaseA: Date.now(), dureeObservationMs: type.observer() });
  else jouer(salle);
}

function jouer(salle) {
  Object.assign(salle.etatMode, { phase: 'jeu', debutPhaseA: Date.now() });
  // Que des faux départs : rien à attendre.
  if (tousOntRepondu(salle)) montrerResultat(salle);
}

function montrerResultat(salle) {
  const { etatMode } = salle;
  etatMode.gains = pointsDesMesures(Object.fromEntries(Object.entries(etatMode.reponses).map(([joueurId, { mesure }]) => [joueurId, mesure])));
  Object.assign(etatMode, { phase: 'resultat', debutPhaseA: Date.now() });
  for (const joueur of salle.joueurs) joueur.score += pointsGagnes(salle, joueur.id);
}

const pointsGagnes = (salle, joueurId) => salle.etatMode.gains[joueurId] ?? 0;

// Une seule réponse par défi. Toucher avant le vert est un faux départ.
export function enregistrerReponse(salle, joueurId, contenu) {
  const { etatMode } = salle;
  const phase = phaseEnCours(salle);
  if (typeof contenu !== 'object' || contenu === null || !participe(salle, joueurId) || etatMode.reponses[joueurId]) return false;
  const defi = defiEnCours(salle);
  if (phase === 'observation' && defi.type === 'reflexe' && contenu.appui === true) {
    etatMode.reponses[joueurId] = { mesure: null, fauxDepart: true };
    return true;
  }
  if (phase !== 'jeu') return false;
  const mesure = TYPES[defi.type].juger(defi, contenu, Date.now() - etatMode.debutPhaseA);
  if (mesure === undefined) return false;
  etatMode.reponses[joueurId] = { mesure };
  return true;
}

export function verifierFinAnticipee(salle) {
  if (phaseEnCours(salle) === 'jeu' && tousOntRepondu(salle)) montrerResultat(salle);
}

export function suivant(salle) {
  if (phaseEnCours(salle) !== 'resultat') return false;
  ouvrirDefi(salle, salle.etatMode.indexDefi + 1);
  return true;
}

// Appelée aussi hors partie, quand l'hôte choisit ce jeu : il n'y a alors aucun défi.
export function echeance(salle) {
  if (!phaseEnCours(salle)) return null;
  const { dureeJeuMs, dureeObservationMs } = salle.etatMode;
  const defi = defiEnCours(salle);
  return echeanceDePhase(salle, {
    annonce: DUREE_ANNONCE_MS,
    observation: dureeObservationMs,
    jeu: TYPES[defi.type].duree?.(defi) ?? dureeJeuMs,
    resultat: DUREE_RESULTAT_MS,
  });
}

export function avancer(salle) {
  const phase = phaseEnCours(salle);
  if (phase === 'annonce') commencer(salle);
  else if (phase === 'observation') jouer(salle);
  else if (phase === 'jeu') montrerResultat(salle);
  else suivant(salle);
}

export function classement(salle) {
  return classementCommun(salle, pointsGagnes);
}

// ---------- Vues ----------

// Le secret ne sort pas, sauf ce que la TV montre pendant l'observation, et la réponse à la fin.
function vueCommune(salle) {
  const { phase, indexDefi, defis } = salle.etatMode;
  const { secret, ...defi } = defiEnCours(salle);
  const type = TYPES[defi.type];
  const vue = { phase, numero: indexDefi + 1, total: defis.length, type: defi.type, nom: type.nom, consigne: type.consigne, tempsRestantMs: null };
  // La durée d'attente du réflexe et le chrono mental resteraient sinon lisibles à l'écran.
  if (phase === 'jeu' && !type.sansChrono) vue.tempsRestantMs = tempsRestantMs(salle, echeance);
  if (phase === 'annonce') return defi.cible ? { ...vue, cible: defi.cible } : vue;
  return { ...vue, defi };
}

export function vueTv(salle) {
  const phase = phaseEnCours(salle);
  if (salle.etat === 'podium') return { classement: classement(salle) };
  if (!phase) return {};
  const { reponses } = salle.etatMode;
  const { secret, type } = defiEnCours(salle);
  const vue = { ...vueCommune(salle), ontRepondu: Object.keys(reponses) };
  if (phase === 'observation' && type !== 'reflexe') return { ...vue, montrer: secret };
  if (phase !== 'resultat') return vue;
  const mesures = Object.entries(reponses).map(([joueurId, { mesure, fauxDepart }]) => ({ joueurId, mesure, fauxDepart: fauxDepart ?? false }));
  return { ...vue, montrer: secret, mesures, classement: classement(salle) };
}

export function vueJoueur(salle, joueur) {
  if (!participe(salle, joueur.id)) return { ecran: 'attente_question' };
  const { phase, reponses } = salle.etatMode;
  const { phase: _, ...base } = vueCommune(salle);
  const reponse = reponses[joueur.id];
  if (phase === 'annonce') return { ...base, ecran: 'annonce' };
  if (phase === 'resultat') {
    return {
      ...base, ecran: 'resultat', mesure: reponse?.mesure ?? null, repondu: Boolean(reponse), fauxDepart: reponse?.fauxDepart ?? false,
      points: pointsGagnes(salle, joueur.id), rang: rangDe(salle, joueur),
    };
  }
  if (reponse) return { ...base, ecran: 'fini', fauxDepart: reponse.fauxDepart ?? false };
  return { ...base, ecran: phase === 'observation' ? 'observer' : 'jouer' };
}
