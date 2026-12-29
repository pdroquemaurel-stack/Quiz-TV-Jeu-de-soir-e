// Le déroulé commun des jeux à questions rapides (Vrai ou faux éclair, Le sondage, Dans l'ordre) :
// question → chacun répond une fois → révélation → question suivante. Chaque jeu n'apporte que
// son contenu, la lecture d'une réponse et le calcul des points.
import { readFileSync } from 'node:fs';
import {
  classement as classementCommun, creerOptions, decalerHeures, echeanceDePhase, listerAttendus, noterQuestionsVues,
  participe, phaseEnCours, questionCourante, questionSuivanteOuPodium, rangDe, tempsRestantMs, tirerQuestions, tousOntRepondu,
} from './commun.js';

// Le contenu d'un mode, lu au premier lancement : le script de vérification signale lui-même un fichier illisible.
export function lecteurDeBanque(fichier) {
  let banque = null;
  return () => {
    banque ??= JSON.parse(readFileSync(new URL(`../../data/${fichier}`, import.meta.url), 'utf8'));
    return banque;
  };
}

// - choix : longueurs, unité et temps des options de l'hôte ;
// - options : pour un mode qui a d'autres réglages que ces deux-là, { lire(salle) } à la place de choix ;
// - tirer(salle, nombre) : les questions (par défaut, au hasard dans la banque) ;
// - preparer(question) : ce qui change à chaque partie (éléments mélangés…), gardé dans etatMode.prepare ;
// - lireReponse(contenu, question, prepare) : la réponse propre, ou null si elle est refusée ;
// - calculer(salle, question) : { joueurId: { points, … } } pour chaque attendu, à la révélation ;
// - vueQuestion(question, prepare) : ce que la TV et les téléphones montrent pendant la question ;
// - vueSolution(question, salle) : ce qui s'ajoute à la révélation ;
// - vueTvEnPlus(salle) : facultatif, pour la TV seulement, pendant la révélation.
export function creerModeQuestions({
  id, choix, options = creerOptions(id, choix), dureeRevelationMs, banque, tirer, preparer = () => null, lireReponse, calculer, vueQuestion, vueSolution, vueTvEnPlus = () => ({}),
}) {
  function demarrerPartie(salle) {
    for (const joueur of salle.joueurs) joueur.score = 0;
    const { longueur, temps } = options.lire(salle);
    const questions = tirer ? tirer(salle, longueur) : tirerQuestions(banque(), salle.questionsVues, longueur);
    noterQuestionsVues(salle, questions);
    salle.etatMode = { questions, dureeQuestionMs: temps * 1000, gains: {}, series: {} };
    ouvrirQuestion(salle, 0);
  }

  function ouvrirQuestion(salle, index) {
    Object.assign(salle.etatMode, {
      phase: 'question',
      indexQuestion: index,
      debutPhaseA: Date.now(),
      attendus: listerAttendus(salle),
      reponses: {},
      gains: {},
      prepare: preparer(salle.etatMode.questions[index]),
    });
  }

  function reveler(salle) {
    const { etatMode } = salle;
    etatMode.gains = calculer(salle, questionCourante(salle));
    Object.assign(etatMode, { phase: 'revelation', debutPhaseA: Date.now() });
    for (const joueur of salle.joueurs) joueur.score += pointsGagnes(salle, joueur.id);
  }

  const pointsGagnes = (salle, joueurId) => salle.etatMode.gains[joueurId]?.points ?? 0;

  function enregistrerReponse(salle, joueurId, contenu) {
    const { etatMode } = salle;
    if (phaseEnCours(salle) !== 'question' || !participe(salle, joueurId) || etatMode.reponses[joueurId]) return false;
    const valeur = lireReponse(contenu, questionCourante(salle), etatMode.prepare);
    if (valeur === null || valeur === undefined) return false;
    etatMode.reponses[joueurId] = { valeur, tempsMs: Date.now() - etatMode.debutPhaseA };
    return true;
  }

  function verifierFinAnticipee(salle) {
    if (phaseEnCours(salle) === 'question' && tousOntRepondu(salle)) reveler(salle);
  }

  function suivant(salle) {
    if (phaseEnCours(salle) !== 'revelation') return false;
    questionSuivanteOuPodium(salle, ouvrirQuestion);
    return true;
  }

  const echeance = (salle) => echeanceDePhase(salle, { question: salle.etatMode.dureeQuestionMs, revelation: dureeRevelationMs });

  function avancer(salle) {
    if (phaseEnCours(salle) === 'question') reveler(salle);
    else suivant(salle);
  }

  const classement = (salle) => classementCommun(salle, pointsGagnes);

  function vueCommune(salle) {
    const { phase, indexQuestion, questions, prepare } = salle.etatMode;
    const question = questionCourante(salle);
    return {
      phase,
      numero: indexQuestion + 1,
      total: questions.length,
      tempsRestantMs: tempsRestantMs(salle, echeance),
      ...vueQuestion(question, prepare),
      ...(phase === 'revelation' && vueSolution(question, salle)),
    };
  }

  function vueTv(salle) {
    const phase = phaseEnCours(salle);
    if (salle.etat === 'podium') return { classement: classement(salle) };
    if (!phase) return {};
    if (phase === 'question') return { ...vueCommune(salle), ontRepondu: Object.keys(salle.etatMode.reponses) };
    return { ...vueCommune(salle), classement: classement(salle), ...vueTvEnPlus(salle) };
  }

  function vueJoueur(salle, joueur) {
    if (!participe(salle, joueur.id)) return { ecran: 'attente_question' };
    const { phase, reponses, gains } = salle.etatMode;
    const { phase: _, ...base } = vueCommune(salle);
    const reponse = reponses[joueur.id]?.valeur ?? null;
    if (phase === 'question') return { ...base, ecran: reponse === null ? 'repondre' : 'envoye', reponse };
    return { ...base, ecran: 'resultat', reponse, ...gains[joueur.id], points: pointsGagnes(salle, joueur.id), rang: rangDe(salle, joueur) };
  }

  return {
    demarrerPartie, enregistrerReponse, verifierFinAnticipee, suivant, echeance, avancer, decalerHeures, classement, vueTv, vueJoueur,
    reglagesParDefaut: options.reglagesParDefaut, validerReglages: options.validerReglages, vueReglages: options.vueReglages,
  };
}
