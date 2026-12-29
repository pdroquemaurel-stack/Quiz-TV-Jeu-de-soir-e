// Mode La suite infernale (docs/modes/suite-infernale.md) : la TV joue une suite de couleurs qui
// s'allonge à chaque manche, chacun la refait sur son téléphone, une touche à la fois.
import {
  classement as classementCommun, creerOptions, echeanceDePhase, listerAttendus, maintenant, participe,
  passerAuPodium, phaseEnCours, rangDe, tempsRestantMs, tousOntRepondu,
} from './commun.js';

export const id = 'suite-infernale';
export const nom = 'La suite infernale';
export const regleCourte = 'La TV joue une suite, tu la refais. Elle s\'allonge. Ta mémoire, non.';
export const joueursMin = 2;
// Reprise après une pause de l'hôte : toutes les heures de etatMode avancent d'autant.
export { decalerHeures } from './commun.js';

export const NOMBRE_COULEURS = 4;
export const LONGUEUR_DEPART = 3;
export const POINTS_PAR_TOUCHE = 100;
export const BONUS_VITESSE_PAR_TOUCHE = 50;
export const POINTS_TOUCHE_RATEE = 20;
export const DUREE_REVELATION_MS = 7000;
// Le temps de lire « Regardez la TV », avant la première couleur, et un souffle après la dernière.
export const DELAI_ECOUTE_MS = 2200;
const FIN_ECOUTE_MS = 400;

const options = creerOptions(id, { longueurs: [5, 8, 12], unite: ['manche', 'manches'], temps: [10, 15, 20] });
export const { reglagesParDefaut, validerReglages, vueReglages } = options;

// ---------- Règles pures ----------

// Plus la suite est longue, plus elle va vite : de 800 à 440 ms par couleur.
export const rythme = (longueur) => Math.max(440, 800 - 40 * (longueur - LONGUEUR_DEPART));

export const dureeEcoute = (longueur) => DELAI_ECOUTE_MS + longueur * rythme(longueur) + FIN_ECOUTE_MS;

const auHasard = () => Math.floor(Math.random() * NOMBRE_COULEURS);

// Une couleur de plus. Jamais trois fois la même d'affilée : on ne saurait plus les compter.
export function allonger(suite) {
  const [avantDerniere, derniere] = suite.slice(-2);
  let couleur = auHasard();
  while (suite.length >= 2 && couleur === derniere && couleur === avantDerniere) couleur = auHasard();
  return [...suite, couleur];
}

export function nouvelleSuite() {
  let suite = [];
  while (suite.length < LONGUEUR_DEPART) suite = allonger(suite);
  return suite;
}

// La suite entière : 100 points par couleur, et jusqu'à 50 de plus par couleur pour la vitesse.
// Une erreur, ou trop lent : 20 points par couleur juste avant l'arrêt.
export function pointsDe({ juste, nombre, tempsMs }, dureeJeuMs) {
  if (!juste) return POINTS_TOUCHE_RATEE * nombre;
  const reste = Math.max(0, 1 - tempsMs / dureeJeuMs);
  return POINTS_PAR_TOUCHE * nombre + Math.round(BONUS_VITESSE_PAR_TOUCHE * nombre * reste);
}

// ---------- Déroulé ----------

export function demarrerPartie(salle) {
  for (const joueur of salle.joueurs) joueur.score = 0;
  const { longueur, temps } = options.lire(salle);
  salle.etatMode = { manches: longueur, dureeJeuMs: temps * 1000 };
  ouvrirManche(salle, 1, nouvelleSuite(), true);
}

// saisies : le nombre de couleurs justes de chacun. reponses : ceux qui ont fini, ou raté.
function ouvrirManche(salle, manche, suite, recommence) {
  const attendus = listerAttendus(salle);
  Object.assign(salle.etatMode, {
    phase: 'ecoute',
    debutPhaseA: Date.now(),
    manche,
    suite,
    recommence,
    attendus,
    saisies: Object.fromEntries(attendus.map((joueurId) => [joueurId, 0])),
    reponses: {},
    gains: {},
  });
}

// Quand personne n'a réussi, la suite est trop longue : on repart d'une nouvelle.
function mancheSuivante(salle) {
  const { manche, manches, suite, reponses } = salle.etatMode;
  if (manche >= manches) {
    passerAuPodium(salle);
    return;
  }
  const reussie = Object.values(reponses).some(({ juste }) => juste);
  ouvrirManche(salle, manche + 1, reussie ? allonger(suite) : nouvelleSuite(), !reussie);
}

function reveler(salle) {
  const { etatMode } = salle;
  const { attendus, reponses, saisies, dureeJeuMs } = etatMode;
  for (const joueurId of attendus) reponses[joueurId] ??= { juste: false, nombre: saisies[joueurId], tropLent: true };
  etatMode.gains = Object.fromEntries(attendus.map((joueurId) => [joueurId, pointsDe(reponses[joueurId], dureeJeuMs)]));
  Object.assign(etatMode, { phase: 'revelation', debutPhaseA: Date.now() });
  for (const joueur of salle.joueurs) joueur.score += pointsGagnes(salle, joueur.id);
}

const pointsGagnes = (salle, joueurId) => salle.etatMode.gains?.[joueurId] ?? 0;

// Une touche : { couleur, place }. La place (0 pour la première) évite qu'un double envoi ne
// compte deux fois. La première erreur arrête le joueur.
export function enregistrerReponse(salle, joueurId, contenu) {
  const { etatMode } = salle;
  if (phaseEnCours(salle) !== 'jeu' || !participe(salle, joueurId) || etatMode.reponses[joueurId]) return false;
  const { couleur, place } = contenu ?? {};
  if (!Number.isInteger(couleur) || couleur < 0 || couleur >= NOMBRE_COULEURS || place !== etatMode.saisies[joueurId]) return false;
  const tempsMs = Date.now() - etatMode.debutPhaseA;
  if (couleur !== etatMode.suite[place]) {
    etatMode.reponses[joueurId] = { juste: false, nombre: place, tempsMs };
    return true;
  }
  etatMode.saisies[joueurId] += 1;
  if (place + 1 === etatMode.suite.length) etatMode.reponses[joueurId] = { juste: true, nombre: place + 1, tempsMs };
  return true;
}

export function verifierFinAnticipee(salle) {
  if (phaseEnCours(salle) === 'jeu' && tousOntRepondu(salle)) reveler(salle);
}

export function suivant(salle) {
  if (phaseEnCours(salle) !== 'revelation') return false;
  mancheSuivante(salle);
  return true;
}

export function echeance(salle) {
  const { suite = [], dureeJeuMs } = salle.etatMode;
  return echeanceDePhase(salle, { ecoute: dureeEcoute(suite.length), jeu: dureeJeuMs, revelation: DUREE_REVELATION_MS });
}

export function avancer(salle) {
  const phase = phaseEnCours(salle);
  if (phase === 'ecoute') {
    Object.assign(salle.etatMode, { phase: 'jeu', debutPhaseA: Date.now() });
    // Tout le monde est parti pendant l'écoute : rien à attendre.
    verifierFinAnticipee(salle);
  } else if (phase === 'jeu') reveler(salle);
  else mancheSuivante(salle);
}

export function classement(salle) {
  return classementCommun(salle, pointsGagnes);
}

// ---------- Vues ----------
// La suite ne part que vers la TV, pendant qu'elle la joue, puis à la révélation. Les téléphones
// ne la reçoivent qu'à la révélation.

function vueCommune(salle) {
  const { phase, manche, manches, suite, recommence } = salle.etatMode;
  return { phase, numero: manche, total: manches, longueur: suite.length, recommence, tempsRestantMs: tempsRestantMs(salle, echeance) };
}

export function vueTv(salle) {
  const phase = phaseEnCours(salle);
  if (salle.etat === 'podium') return { classement: classement(salle) };
  if (!phase) return {};
  const { suite, saisies, reponses, debutPhaseA } = salle.etatMode;
  const vue = vueCommune(salle);
  if (phase === 'ecoute') {
    return { ...vue, suite, delaiMs: DELAI_ECOUTE_MS, rythmeMs: rythme(suite.length), tempsEcouleMs: maintenant(salle) - debutPhaseA };
  }
  const lignes = Object.keys(saisies).map((joueurId) => ({
    joueurId, nombre: saisies[joueurId], fini: Boolean(reponses[joueurId]), juste: reponses[joueurId]?.juste ?? false,
  }));
  return phase === 'jeu' ? { ...vue, lignes } : { ...vue, lignes, suite, classement: classement(salle) };
}

export function vueJoueur(salle, joueur) {
  if (!participe(salle, joueur.id)) return { ecran: 'attente_question' };
  const { phase, saisies, reponses, suite } = salle.etatMode;
  const { phase: _, ...base } = vueCommune(salle);
  const reponse = reponses[joueur.id];
  if (phase === 'ecoute') return { ...base, ecran: 'ecouter' };
  if (phase === 'jeu' && !reponse) return { ...base, ecran: 'jouer', nombre: saisies[joueur.id] };
  const { juste, nombre, tropLent = false } = reponse;
  if (phase === 'jeu') return { ...base, ecran: 'fini', juste, nombre };
  return { ...base, ecran: 'resultat', juste, nombre, tropLent, suite, points: pointsGagnes(salle, joueur.id), rang: rangDe(salle, joueur) };
}
