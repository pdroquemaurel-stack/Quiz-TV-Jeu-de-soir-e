// Ce que reçoivent la TV (salle:etat) et chaque téléphone (joueur:etat).
// Le contenu propre à un mode vient de son vueTv / vueJoueur.
import { classementGlobal, estDepartage } from './medailles.js';
import { tenues } from './accessoires.js';
import { FICHES } from './fiches.js';
import { rangDe } from './modes/commun.js';
import { attribuerTitres } from './aventure.js';
import { modes, modesAVenir } from './modes/index.js';
import { joueursPresents } from './presents.js';
import { assezDeJoueurs, exclusionTermine, modeDe, modeDisponible, peutChoisirAnimal } from './salles.js';

// Tous les modes pour le sélecteur de l'hôte : les jouables, puis ceux à venir.
function listeModes(salle) {
  const jouables = Object.values(modes).map((mode) => ({
    id: mode.id,
    nom: mode.nom,
    fiche: FICHES[mode.id] ?? null,
    joueursMin: mode.joueursMin,
    disponible: modeDisponible(salle, mode),
    bientot: false,
  }));
  const aVenir = modesAVenir.map(({ id, nom, joueursMin }) => ({
    id, nom, joueursMin, disponible: false, bientot: true,
  }));
  return [...jouables, ...aVenir];
}

// Ce que les écrans montrent des réglages du mode, ou null si le mode n'en a pas.
function vueReglages(salle) {
  return modeDe(salle).vueReglages?.(salle) ?? null;
}

// L'étape affichée, même chaîne que celle de la TV (« partie:revelation:10 »).
// Construite depuis la vue publique du mode, sans lire etatMode.
export function etapeCourante(salle) {
  if (salle.etat === 'annonce') return `annonce:${salle.annonce.etape}:${salle.annonce.numero}`;
  const { phase = '', numero = '' } = vueDuMode(salle);
  return `${salle.etat}:${phase}:${numero}`;
}

// Hors partie et podium, le mode choisi peut ne pas être celui qui vient d'être joué : son
// vueTv n'a rien à lire dans etatMode, on ne l'appelle pas.
function vueDuMode(salle) {
  return salle.etat === 'partie' || salle.etat === 'podium' ? modeDe(salle).vueTv(salle) ?? {} : {};
}

export function vueTv(salle) {
  // La clé de chaque joueur ne part jamais vers la TV, celle des exclus non plus.
  const joueurs = salle.joueurs.map(({ cle, ...joueur }) => joueur);
  const { suivi, exclusions, ...partagee } = salle;
  const vue = { ...partagee, joueurs, etatMode: vueDuMode(salle), commentaire: suivi?.dernier ?? null, tenues: tenues(salle) };
  if (salle.etat === 'partie') return vue;
  const { id, nom, regleCourte, joueursMin } = modeDe(salle);
  return {
    ...vue,
    modeChoisi: { id, nom, regleCourte, joueursMin, assezDeJoueurs: assezDeJoueurs(salle) },
    reglages: vueReglages(salle),
    tableau: classementGlobal(salle.joueurs),
    titres: salle.etat === 'grandGagnant' ? attribuerTitres(salle.joueurs) : null,
    annonceVue: salle.etat === 'annonce' ? vueAnnonce(salle) : null,
    departage: salle.format.type === 'aventure' && estDepartage(salle.joueurs, salle.numeroPartie, salle.format.jeux),
  };
}

export function vueJoueur(salle, joueur) {
  const estHote = salle.hoteId === joueur.id;
  const vue = {
    ecran: 'attente',
    mode: salle.mode,
    id: joueur.id,
    cle: joueur.cle,
    pseudo: joueur.pseudo,
    couleur: joueur.couleur,
    tenues: tenues(salle),
    score: joueur.score,
    estHote,
    peutTerminer: estHote && salle.etat === 'partie',
    pause: Boolean(salle.pause),
    etape: etapeCourante(salle),
    ...(estHote ? joueursAExclure(salle) : {}),
  };
  if (salle.etat === 'partie') {
    const scores = estHote && salle.pause ? {
      scoresPause: scoresACorriger(salle), animateur: salle.animateur, ambiance: salle.ambiance,
    } : {};
    return { ...vue, ...modeDe(salle).vueJoueur(salle, joueur), ...scores };
  }

  // Hors partie : le mode choisi, et le sélecteur pour l'hôte.
  const horsPartie = {
    ...vue,
    modeChoisi: modeDe(salle).nom,
    assezDeJoueurs: assezDeJoueurs(salle),
    format: salle.format,
    formatValide: salle.formatValide,
    reglages: vueReglages(salle),
    pointsGlobaux: joueur.pointsGlobaux,
    accessoires: joueur.accessoires ?? [],
    accessoire: joueur.accessoire ?? null,
    peutChoisirAnimal: peutChoisirAnimal(salle, joueur),
    animauxPris: salle.joueurs.filter((autre) => autre !== joueur).map((autre) => autre.couleur),
  };
  if (estHote) {
    horsPartie.modes = listeModes(salle);
    horsPartie.exclus = salle.roue.exclus;
    horsPartie.animateur = salle.animateur;
    horsPartie.ambiance = salle.ambiance;
  }
  if (salle.etat === 'annonce') {
    return {
      ...horsPartie,
      ecran: 'avant_jeu',
      annonce: vueAnnonce(salle),
      pret: salle.annonce.prets.includes(joueur.id),
    };
  }
  if (salle.etat === 'podium') return { ...horsPartie, ...vueFin(salle, joueur) };
  if (salle.etat === 'tableau' || salle.etat === 'grandGagnant') {
    return { ...horsPartie, ...vueTableau(salle, joueur) };
  }
  return horsPartie;
}

function vueAnnonce(salle) {
  const { etape, numero, quartiers, parRoue, prets, finA } = salle.annonce;
  const nom = (id) => ({ id, nom: modes[id].nom });
  return {
    etape,
    numero,
    parRoue,
    prets,
    jeu: nom(salle.mode),
    quartiers: quartiers.map(nom),
    peutRefuser: parRoue && !salle.roue.refusUtilise,
    tempsRestantMs: finA === null ? null : Math.max(0, finA - Date.now()),
  };
}

// Pour le menu pause de l'hôte : tous les joueurs de la partie, dans l'ordre d'arrivée.
function scoresACorriger(salle) {
  return joueursPresents(salle).map(({ id, pseudo, couleur, score }) => ({ id, pseudo, couleur, score }));
}

// Pour l'hôte seul : les joueurs qu'il peut exclure, à tout moment de la soirée.
function joueursAExclure(salle) {
  return {
    joueursSalle: joueursPresents(salle)
      .filter((joueur) => joueur.id !== salle.hoteId)
      .map(({ id, pseudo, couleur, connecte }) => ({ id, pseudo, couleur, connecte })),
    exclusionTermine: exclusionTermine(salle),
  };
}

function vueFin(salle, joueur) {
  const medaille = salle.medaillesPartie[joueur.id] ?? null;
  return {
    ecran: 'fin',
    rang: rangDe(salle, joueur),
    medaille,
    gain: salle.gainsPartie?.[joueur.id] ?? 0,
    nouvelAccessoire: joueur.nouvelAccessoire ?? null,
  };
}

// Écrans « tableau » et « grandGagnant ».
function vueTableau(salle, joueur) {
  const gagnant = salle.joueurs.find((autre) => autre.id === salle.grandGagnantId);
  return {
    ecran: salle.etat,
    rangGlobal: classementGlobal(salle.joueurs).find((ligne) => ligne.id === joueur.id).rang,
    numeroPartie: salle.numeroPartie,
    grandGagnant: gagnant ? gagnant.pseudo : null,
    estGrandGagnant: salle.grandGagnantId === joueur.id,
    titre: salle.etat === 'grandGagnant' ? attribuerTitres(salle.joueurs)[joueur.id] : null,
  };
}
