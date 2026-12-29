// Mode Le mot interdit (docs/modes/jeux-rapides.md) : faire deviner un mot à voix haute sans dire
// les trois mots les plus évidents. Un censeur surveille.
import {
  classement as classementCommun, creerOptions, echeanceDePhase, listerAttendus, melanger, noterQuestionsVues,
  participe, passerAuPodium, phaseEnCours, rangDe, tempsRestantMs, tirerQuestions,
} from './commun.js';
import { lecteurDeBanque } from './manches.js';

export const id = 'mot-interdit';
export const nom = 'Le mot interdit';
export const regleCourte = 'Fais deviner sans dire l\'évidence. Le censeur n\'a aucun humour.';
export const joueursMin = 3;
// Reprise après une pause de l'hôte : toutes les heures de etatMode avancent d'autant.
export { decalerHeures } from './commun.js';

export const banqueMotInterdit = lecteurDeBanque('mot-interdit.json');
export const DUREE_PREPARATION_MS = 6000;
export const DUREE_BILAN_MS = 8000;
export const POINTS_MOT = 200;
// À trois, celui qui parle et celui qui devine ont besoin de tout le monde : pas de censeur.
const JOUEURS_POUR_CENSEUR = 4;
const CARTES_PAR_TOUR = 25;

// Longueur : le nombre de tours de parole de chacun.
const options = creerOptions(id, { longueurs: [1, 2, 3], unite: ['tour par joueur', 'tours par joueur'], temps: [45, 60, 90] });
export const { validerReglages, vueReglages } = options;
export const reglagesParDefaut = () => ({ longueur: 1, temps: 60 });
const reglagesDe = (salle) => salle.reglagesMode?.[id] ?? reglagesParDefaut();

export function demarrerPartie(salle) {
  for (const joueur of salle.joueurs) joueur.score = 0;
  const { longueur, temps } = reglagesDe(salle);
  const ordre = melanger(listerAttendus(salle));
  salle.etatMode = { ordre: Array.from({ length: longueur }, () => ordre).flat(), indexTour: -1, dureeTourMs: temps * 1000 };
  tourSuivant(salle);
}

const estConnecte = (salle, joueurId) => salle.joueurs.some((joueur) => joueur.id === joueurId && joueur.connecte);

// Un absent passe son tour. Le censeur est le prochain joueur connecté de l'ordre.
function tourSuivant(salle) {
  const { etatMode } = salle;
  const { ordre } = etatMode;
  do etatMode.indexTour += 1;
  while (etatMode.indexTour < ordre.length && !estConnecte(salle, ordre[etatMode.indexTour]));
  if (etatMode.indexTour >= ordre.length) {
    passerAuPodium(salle);
    return;
  }
  const attendus = listerAttendus(salle);
  const orateur = ordre[etatMode.indexTour];
  const suivants = [...ordre.slice(etatMode.indexTour + 1), ...ordre].filter((joueurId) => joueurId !== orateur && attendus.includes(joueurId));
  const cartes = tirerQuestions(banqueMotInterdit(), salle.questionsVues, CARTES_PAR_TOUR);
  Object.assign(etatMode, {
    phase: 'preparation', debutPhaseA: Date.now(), attendus, orateur, cartes, indexCarte: 0, faites: [], reponses: {},
    censeur: attendus.length >= JOUEURS_POUR_CENSEUR ? suivants[0] ?? null : null,
  });
}

const carteEnCours = ({ cartes, indexCarte }) => cartes[indexCarte % cartes.length];

function devineurs(salle) {
  const { attendus, orateur, censeur } = salle.etatMode;
  return salle.joueurs.filter((joueur) => attendus.includes(joueur.id) && joueur.id !== orateur && joueur.id !== censeur);
}

function carteSuivante(salle, resultat) {
  const { etatMode } = salle;
  const carte = carteEnCours(etatMode);
  noterQuestionsVues(salle, [carte]);
  etatMode.faites.push({ mot: carte.mot, ...resultat });
  etatMode.indexCarte += 1;
}

// L'orateur : { trouvePar: joueurId } ou { passer: true }. Le censeur : { interdit: true }.
// « carte » (le numéro affiché) évite qu'un double appui ne compte pour la carte suivante.
export function enregistrerReponse(salle, joueurId, contenu) {
  const { etatMode } = salle;
  if (typeof contenu !== 'object' || contenu === null) return false;
  if (phaseEnCours(salle) === 'preparation' && joueurId === etatMode.orateur && contenu.commencer === true) {
    commencer(salle);
    return true;
  }
  if (phaseEnCours(salle) !== 'parole' || contenu.carte !== etatMode.indexCarte) return false;
  if (joueurId === etatMode.censeur && contenu.interdit === true) carteSuivante(salle, { interdit: true });
  else if (joueurId !== etatMode.orateur) return false;
  else if (contenu.passer === true) carteSuivante(salle, { passe: true });
  else if (devineurs(salle).some((joueur) => joueur.id === contenu.trouvePar)) carteSuivante(salle, { trouvePar: contenu.trouvePar });
  else return false;
  return true;
}

function commencer(salle) {
  Object.assign(salle.etatMode, { phase: 'parole', debutPhaseA: Date.now() });
}

// L'hôte a exclu ce joueur : il ne devine plus et n'est plus censeur. L'orateur exclu passe
// son tour, comme un orateur déconnecté (verifierFinAnticipee).
export function exclure(salle, joueurId) {
  const { etatMode } = salle;
  if (joueurId === etatMode.orateur) return;
  etatMode.attendus = etatMode.attendus.filter((autre) => autre !== joueurId);
  // Plus personne pour deviner : le censeur devine à son tour, ou le tour s'arrête.
  if (joueurId === etatMode.censeur || devineurs(salle).length === 0) etatMode.censeur = null;
  if (devineurs(salle).length > 0) return;
  if (etatMode.phase === 'parole') ouvrirBilan(salle);
  else if (etatMode.phase === 'preparation') tourSuivant(salle);
}

function pointsGagnes(salle, joueurId) {
  const { phase, faites, orateur } = salle.etatMode;
  if (phase !== 'bilan') return 0;
  return POINTS_MOT * faites.filter(({ trouvePar }) => trouvePar && (joueurId === orateur || joueurId === trouvePar)).length;
}

function ouvrirBilan(salle) {
  Object.assign(salle.etatMode, { phase: 'bilan', debutPhaseA: Date.now() });
  for (const joueur of salle.joueurs) joueur.score += pointsGagnes(salle, joueur.id);
}

export function verifierFinAnticipee(salle) {
  const phase = phaseEnCours(salle);
  const { orateur } = salle.etatMode;
  if (phase === 'preparation' && !estConnecte(salle, orateur)) tourSuivant(salle);
  else if (phase === 'parole' && !estConnecte(salle, orateur)) ouvrirBilan(salle);
}

export function suivant(salle) {
  if (phaseEnCours(salle) !== 'bilan') return false;
  tourSuivant(salle);
  return true;
}

export function echeance(salle) {
  return echeanceDePhase(salle, { preparation: DUREE_PREPARATION_MS, parole: salle.etatMode.dureeTourMs, bilan: DUREE_BILAN_MS });
}

export function avancer(salle) {
  const phase = phaseEnCours(salle);
  if (phase === 'preparation') commencer(salle);
  else if (phase === 'parole') ouvrirBilan(salle);
  else suivant(salle);
}

export function classement(salle) {
  return classementCommun(salle, pointsGagnes);
}

// ---------- Vues ----------
// La carte ne part qu'à l'orateur et au censeur. La TV ne la montre qu'une fois jouée.

const pseudoDe = (salle, joueurId) => salle.joueurs.find((joueur) => joueur.id === joueurId)?.pseudo ?? null;

function vueCommune(salle) {
  const { phase, indexTour, ordre, faites } = salle.etatMode;
  return {
    phase, numero: indexTour + 1, total: ordre.length, trouves: faites.filter(({ trouvePar }) => trouvePar).length, tempsRestantMs: tempsRestantMs(salle, echeance),
  };
}

export function vueTv(salle) {
  const phase = phaseEnCours(salle);
  if (salle.etat === 'podium') return { classement: classement(salle) };
  if (!phase) return {};
  const { orateur, censeur, faites } = salle.etatMode;
  const vue = { ...vueCommune(salle), orateur, censeur, faites };
  return phase === 'bilan' ? { ...vue, classement: classement(salle) } : vue;
}

export function vueJoueur(salle, joueur) {
  if (!participe(salle, joueur.id)) return { ecran: 'attente_question' };
  const { phase, orateur, censeur, indexCarte } = salle.etatMode;
  const base = { ...vueCommune(salle), orateur: pseudoDe(salle, orateur), censeur: pseudoDe(salle, censeur) };
  delete base.phase;
  const role = { [orateur]: 'parler', [censeur]: 'censurer' }[joueur.id] ?? 'deviner';
  if (phase === 'preparation') return { ...base, ecran: 'preparation', role };
  if (phase === 'bilan') return { ...base, ecran: 'resultat', role, points: pointsGagnes(salle, joueur.id), rang: rangDe(salle, joueur) };
  if (role === 'deviner') return { ...base, ecran: role };
  const { mot, interdits } = carteEnCours(salle.etatMode);
  const vue = { ...base, ecran: role, carte: indexCarte, mot, interdits };
  return role === 'parler' ? { ...vue, devineurs: devineurs(salle).map(({ id: autre, pseudo, couleur }) => ({ id: autre, pseudo, couleur })) } : vue;
}
