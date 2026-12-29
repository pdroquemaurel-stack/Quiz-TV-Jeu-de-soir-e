// Mode Dessine et devine (docs/modes/dessin.md) : un joueur choisit un mot parmi trois et le
// dessine sur son téléphone, la TV montre le dessin en direct, les autres écrivent leurs propositions.
import { readFileSync } from 'node:fs';
import {
  classement as classementCommun, cleReponse, creerOptions, echeanceDePhase, listerAttendus,
  melanger, noterQuestionsVues, participe, passerAuPodium, phaseEnCours, rangDe, tempsRestantMs, tirerQuestions,
} from './commun.js';
import { appliquerTout, creerDessin } from '../dessin.js';

export const id = 'dessin';
export const nom = 'Dessine et devine';
export const regleCourte = 'Un joueur dessine, les autres devinent. Le talent n\'est pas exigé, heureusement.';
export const joueursMin = 3;
// Reprise après une pause de l'hôte : toutes les heures de etatMode avancent d'autant.
export { decalerHeures } from './commun.js';

export const DUREE_CHOIX_MS = 15000;
export const DUREE_REVELATION_MS = 9000;
export const NB_MOTS_PROPOSES = 3;
export const LONGUEUR_MAX_PROPOSITION = 40;
const PROPOSITIONS_AFFICHEES = 6;

// Lue au premier lancement : le script de vérification signale lui-même un fichier illisible.
let banque = null;

export function banqueDessin() {
  banque ??= JSON.parse(readFileSync(new URL('../../data/dessin.json', import.meta.url), 'utf8'));
  return banque;
}

// Longueur : le nombre de fois où chacun dessine.
const options = creerOptions(id, {
  longueurs: [1, 2, 3], unite: ['dessin par joueur', 'dessins par joueur'], temps: [60, 80, 120],
});
export const { validerReglages, vueReglages } = options;
export const reglagesParDefaut = () => ({ longueur: 1, temps: 80 });
const reglagesDe = (salle) => salle.reglagesMode?.[id] ?? reglagesParDefaut();

// ---------- Règles pures ----------

// De 1 000 (tout de suite) à 300 (à la dernière seconde).
export function pointsPourTrouver(tempsMs, dureeMs) {
  return Math.round(1000 - 700 * Math.min(1, Math.max(0, tempsMs / dureeMs)));
}

// Le dessinateur gagne la moyenne des points de ceux qui devaient deviner : un dessin que
// personne ne trouve ne rapporte rien, un dessin compris de tous vite rapporte près de 1 000.
export function pointsDuDessinateur(pointsDesAutres) {
  if (pointsDesAutres.length === 0) return 0;
  return Math.round(pointsDesAutres.reduce((total, points) => total + points, 0) / pointsDesAutres.length);
}

// « Tour Eiffel » → [{ lettres: 4 }, { lettres: 6 }]. devoiles : places des lettres données en indice.
export function masquer(mot, devoiles = []) {
  return [...mot].map((signe, place) => {
    if (!/\p{L}|\d/u.test(signe)) return signe;
    return devoiles.includes(place) ? signe.toLocaleUpperCase('fr') : '_';
  }).join('');
}

// Deux mots à une faute près : une lettre en trop, en moins ou à la place d'une autre.
export function presque(a, b) {
  if (a === b || Math.abs(a.length - b.length) > 1 || Math.min(a.length, b.length) < 4) return false;
  let debut = 0;
  while (debut < a.length && a[debut] === b[debut]) debut += 1;
  let fin = 0;
  while (fin < Math.min(a.length, b.length) - debut && a.at(-1 - fin) === b.at(-1 - fin)) fin += 1;
  return Math.max(a.length, b.length) - debut - fin <= 1;
}

// ---------- Déroulé ----------

export function demarrerPartie(salle) {
  for (const joueur of salle.joueurs) joueur.score = 0;
  const { longueur } = reglagesDe(salle);
  const ordre = melanger(listerAttendus(salle));
  salle.etatMode = {
    ordre: Array.from({ length: longueur }, () => ordre).flat(),
    indexTour: -1,
    dureeDessinMs: reglagesDe(salle).temps * 1000,
  };
  tourSuivant(salle);
}

const estConnecte = (salle, joueurId) => salle.joueurs.some((joueur) => joueur.id === joueurId && joueur.connecte);

// Un dessinateur absent passe son tour.
function tourSuivant(salle) {
  const { etatMode } = salle;
  do etatMode.indexTour += 1;
  while (etatMode.indexTour < etatMode.ordre.length && !estConnecte(salle, etatMode.ordre[etatMode.indexTour]));
  if (etatMode.indexTour >= etatMode.ordre.length) {
    passerAuPodium(salle);
    return;
  }
  Object.assign(etatMode, {
    phase: 'choix',
    debutPhaseA: Date.now(),
    dessinateur: etatMode.ordre[etatMode.indexTour],
    attendus: listerAttendus(salle),
    choix: tirerChoix(salle),
    mot: null,
    dessin: creerDessin(),
    trouves: {},
    propositions: [],
    indices: [],
    indicesDonnes: 0,
  });
}

// Un mot facile, un moyen, un difficile.
function tirerChoix(salle) {
  const choix = [1, 2, 3].flatMap((niveau) => tirerQuestions(
    banqueDessin().filter((entree) => entree.niveau === niveau), salle.questionsVues, 1,
  ));
  noterQuestionsVues(salle, choix);
  return choix;
}

function commencerDessin(salle, index) {
  const { etatMode } = salle;
  const { mot } = etatMode.choix[index];
  // Les deux lettres données en indice, dans l'ordre où elles apparaîtront.
  const places = [...mot].map((signe, place) => (/\p{L}/u.test(signe) ? place : -1)).filter((place) => place >= 0);
  Object.assign(etatMode, {
    phase: 'dessin', debutPhaseA: Date.now(), mot, indices: places.length > 4 ? melanger(places).slice(0, 2) : [],
  });
}

const devineurs = (salle) => salle.etatMode.attendus.filter((joueurId) => joueurId !== salle.etatMode.dessinateur);

// En `choix` : { mot: 0 | 1 | 2 } du dessinateur. En `dessin` : { proposition: 'texte' } d'un autre.
export function enregistrerReponse(salle, joueurId, contenu) {
  const phase = phaseEnCours(salle);
  const { etatMode } = salle;
  if (typeof contenu !== 'object' || contenu === null) return false;
  if (phase === 'choix') {
    if (joueurId !== etatMode.dessinateur || !Number.isInteger(contenu.mot) || !etatMode.choix[contenu.mot]) return false;
    commencerDessin(salle, contenu.mot);
    return true;
  }
  if (phase !== 'dessin' || joueurId === etatMode.dessinateur || !participe(salle, joueurId)) return false;
  return proposer(salle, joueurId, contenu.proposition);
}

function proposer(salle, joueurId, texte) {
  const { etatMode } = salle;
  if (etatMode.trouves[joueurId] || typeof texte !== 'string') return false;
  const propre = texte.trim();
  const cle = cleReponse(propre);
  if (propre.length > LONGUEUR_MAX_PROPOSITION || cle === '') return false;
  const cleMot = cleReponse(etatMode.mot);
  if (cle === cleMot) {
    const tempsMs = Date.now() - etatMode.debutPhaseA;
    etatMode.trouves[joueurId] = { tempsMs, points: pointsPourTrouver(tempsMs, etatMode.dureeDessinMs) };
    etatMode.propositions.push({ joueurId, trouve: true });
  } else {
    etatMode.propositions.push({ joueurId, texte: propre, presque: presque(cle, cleMot) });
  }
  etatMode.propositions = etatMode.propositions.slice(-40);
  return true;
}

// Les traits du dessinateur partent tout de suite à la TV, sans rediffuser l'état.
// { operations } du dessinateur ; { demander: true } de la TV ou du dessinateur qui recharge.
export function recevoirDirect(salle, joueurId, donnees) {
  const { etatMode } = salle;
  const phase = phaseEnCours(salle);
  if (phase !== 'dessin' && phase !== 'revelation') return null;
  const cle = etatMode.indexTour;
  if (donnees?.demander === true) {
    if (joueurId !== null && joueurId !== etatMode.dessinateur) return null;
    return { moi: { cle, tout: etatMode.dessin.operations } };
  }
  if (phase !== 'dessin' || joueurId !== etatMode.dessinateur) return null;
  const operations = appliquerTout(etatMode.dessin, donnees?.operations);
  return operations.length ? { tv: { cle, operations } } : null;
}

// Tout le monde a trouvé, ou le dessinateur est parti.
export function verifierFinAnticipee(salle) {
  const phase = phaseEnCours(salle);
  const { etatMode } = salle;
  if (phase === 'choix' && !estConnecte(salle, etatMode.dessinateur)) tourSuivant(salle);
  if (phase !== 'dessin') return;
  const restants = devineurs(salle).filter((joueurId) => estConnecte(salle, joueurId) && !etatMode.trouves[joueurId]);
  if (restants.length === 0 || !estConnecte(salle, etatMode.dessinateur)) reveler(salle);
}

function pointsGagnes(salle, joueurId) {
  const { phase, trouves, dessinateur } = salle.etatMode;
  if (phase !== 'revelation') return 0;
  if (joueurId !== dessinateur) return trouves[joueurId]?.points ?? 0;
  return pointsDuDessinateur(devineurs(salle).map((autre) => trouves[autre]?.points ?? 0));
}

function reveler(salle) {
  salle.etatMode.phase = 'revelation';
  salle.etatMode.debutPhaseA = Date.now();
  for (const joueur of salle.joueurs) joueur.score += pointsGagnes(salle, joueur.id);
}

// « Suivant » de l'hôte pendant la révélation. Renvoie true si quelque chose a changé.
export function suivant(salle) {
  if (phaseEnCours(salle) !== 'revelation') return false;
  tourSuivant(salle);
  return true;
}

// L'heure du prochain changement : les indices tombent à la moitié et aux trois quarts du temps.
function prochainIndice(salle) {
  const { debutPhaseA, dureeDessinMs, indices, indicesDonnes = 0 } = salle.etatMode;
  if (indicesDonnes >= indices.length) return null;
  return debutPhaseA + dureeDessinMs * (indicesDonnes === 0 ? 0.5 : 0.75);
}

function finDePhase(salle) {
  return echeanceDePhase(salle, {
    choix: DUREE_CHOIX_MS, dessin: salle.etatMode.dureeDessinMs, revelation: DUREE_REVELATION_MS,
  });
}

export function echeance(salle) {
  if (phaseEnCours(salle) === 'dessin') return prochainIndice(salle) ?? finDePhase(salle);
  return finDePhase(salle);
}

// Appelée quand l'échéance est atteinte.
export function avancer(salle) {
  const phase = phaseEnCours(salle);
  const { etatMode } = salle;
  // Pas de choix à temps : le mot facile.
  if (phase === 'choix') commencerDessin(salle, 0);
  else if (phase === 'dessin' && prochainIndice(salle) !== null) etatMode.indicesDonnes = (etatMode.indicesDonnes ?? 0) + 1;
  else if (phase === 'dessin') reveler(salle);
  else if (phase === 'revelation') tourSuivant(salle);
}

export function classement(salle) {
  return classementCommun(salle, pointsGagnes);
}

// ---------- Vues ----------
// Le mot n'est connu que du dessinateur, jusqu'à la révélation.

function vueTour(salle) {
  const { phase, indexTour, ordre, dessinateur, mot, indices, indicesDonnes = 0 } = salle.etatMode;
  const vue = {
    phase,
    numero: indexTour + 1,
    total: ordre.length,
    dessinateur,
    tempsRestantMs: tempsRestantMs(salle, finDePhase),
  };
  if (phase === 'dessin') vue.masque = masquer(mot, indices.slice(0, indicesDonnes));
  if (phase === 'revelation') vue.mot = mot;
  return vue;
}

export function vueTv(salle) {
  const phase = phaseEnCours(salle);
  if (salle.etat === 'podium') return { classement: classement(salle) };
  if (!phase) return {};
  const { propositions, trouves } = salle.etatMode;
  const vue = { ...vueTour(salle), trouves: Object.keys(trouves) };
  if (phase === 'dessin') vue.propositions = propositions.slice(-PROPOSITIONS_AFFICHEES).map(({ joueurId, texte, trouve }) => ({ joueurId, texte, trouve }));
  if (phase === 'revelation') vue.classement = classement(salle);
  return vue;
}

export function vueJoueur(salle, joueur) {
  if (!participe(salle, joueur.id)) return { ecran: 'attente_question' };
  const { phase, dessinateur, choix, mot, trouves, propositions } = salle.etatMode;
  const { dessinateur: _, ...tour } = vueTour(salle);
  const base = { ...tour, dessinateur: salle.joueurs.find((autre) => autre.id === dessinateur)?.pseudo ?? '?' };
  const jeDessine = joueur.id === dessinateur;
  if (phase === 'choix') {
    return jeDessine
      ? { ...base, ecran: 'choisir', mots: choix.map(({ mot: texte, niveau }) => ({ texte, niveau })) }
      : { ...base, ecran: 'patienter' };
  }
  if (phase === 'dessin') {
    if (jeDessine) return { ...base, ecran: 'dessiner', mot };
    if (trouves[joueur.id]) return { ...base, ecran: 'trouve', mot, points: trouves[joueur.id].points };
    const derniere = propositions.findLast((proposition) => proposition.joueurId === joueur.id);
    return { ...base, ecran: 'deviner', derniere: derniere ? { texte: derniere.texte, presque: derniere.presque } : null };
  }
  return {
    ...base,
    ecran: 'resultat',
    jeDessine,
    trouvePar: Object.keys(trouves).length,
    points: pointsGagnes(salle, joueur.id),
    rang: rangDe(salle, joueur),
  };
}

