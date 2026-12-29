// Robots joueurs : des parties complètes de chaque mode, avec de faux joueurs qui répondent, se
// trompent, se déconnectent, reviennent, mettent en pause et envoient n'importe quoi.
// Tout se passe dans ce processus, avec une fausse horloge : une partie de 10 minutes se joue
// en quelques millisecondes.
//
//   node scripts/robots.js [parties par mode et par nombre de joueurs] [mode]
//
// Une partie bloquée, une erreur ou un score impossible arrête le programme avec la graine à rejouer.

import { pathToFileURL } from 'node:url';
import { modes } from '../server/modes/index.js';
import { remplacerChercher } from '../server/wikipedia.js';
import {
  ajouterJoueur, creerSalle, demarrerPartie, exclureJoueur, fermerSalle, mettreEnPause, passerApresPodium, reprendrePartie, transfererHote,
} from '../server/salles.js';
import { vueJoueur, vueTv } from '../server/vues.js';
import { robotsNouveaux } from './robots-modes.js';

const PSEUDOS = ['Léa', 'Sam', 'Noa', 'Paul', 'Inès', 'Hugo', 'Zoé', 'Malik', 'Jade', 'Maximilienne'];
const ETAPES_MAX = 6000;

// Hasard reproductible (mulberry32) : une partie ratée se rejoue avec sa graine.
export function creerHasard(graine) {
  let etat = graine >>> 0;
  return () => {
    etat = (etat + 0x6D2B79F5) >>> 0;
    let t = etat;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const auHasard = (liste) => liste[Math.floor(Math.random() * liste.length)];
const entier = (min, max) => min + Math.floor(Math.random() * (max - min + 1));
const MOTS = ['Fraise', 'Le chat', 'Une bouteille à la mer', 'Pomme', 'fraises', 'Tour Eiffel', 'Oui', 'Un très très long texte ici'];

// Ce que chaque robot répond, d'après ce que son téléphone lui montre. Rien : il attend.
export const robots = {
  quiz: { repondre: () => entier(0, 3) },
  estimation: { repondre: () => entier(0, 5000) },
  'qui-de-nous': { voter: (vue) => auHasard(vue.candidats).id },
  undercover: { voter: (vue) => auHasard(vue.candidats).id, deviner: () => auHasard(MOTS) },
  'meme-reponse': { repondre: () => auHasard(MOTS) },
  bluff: { ecrire: () => auHasard(MOTS), voter: () => entier(0, 10) },
  legende: { ecrire: () => auHasard(MOTS), voter: () => entier(0, 10) },
  'blind-test': {
    relais: () => ({ lancer: true }),
    maitre_classique: (vue) => ({ titre: auHasard(vue.designables)?.id ?? null, artiste: null }),
    maitre_mix: () => (Math.random() < 0.3 ? { personne: entier(0, 4) } : { arreter: entier(0, 3) }),
    maitre_designation: (vue) => ({ joueur: auHasard(vue.designables)?.id, trouve: auHasard(['titre', 'artiste', 'les-deux']) }),
    resultat: (vue) => (vue.estMaitre ? { passer: true } : undefined),
  },
  geoquiz: { devinette: () => ({ lat: entier(-80, 80), lng: entier(-179, 179), valide: Math.random() < 0.5 }) },
  'mot-le-plus-long': {
    recherche: (vue) => ({ mot: [...vue.lettres].slice(0, entier(2, 6)).join(''), valide: Math.random() < 0.5 }),
  },
  'le-compte-est-bon': {
    recherche: (vue) => (vue.propositions.length && Math.random() < 0.5
      ? { action: 'fini' }
      : { action: 'proposer', etapes: [{ a: 0, op: '+', b: 1 }] }),
  },
  'petit-bac': {
    ecriture: (vue) => ({ action: Math.random() < 0.4 ? 'stop' : 'ecrire', textes: vue.categories.map((_, i) => (i === 5 && Math.random() < 0.3 ? '' : `${vue.lettre}abc${entier(1, 3)}`)) }),
    validation_hote: () => ({ action: 'categorie', index: entier(0, 5) }),
  },
  nuancier: { nuancier: () => ({ teinte: entier(0, 359), luminosite: entier(20, 80), valide: Math.random() < 0.6 }) },
  'defi-encheres': {
    encheres: (vue) => (!vue.estAuteur && Math.random() < 0.4 ? { encherir: vue.enchere + 1 } : undefined),
    arbitre: () => ({ compter: Math.random() < 0.9 ? 1 : -1 }),
  },
  'qui-suis-je': {
    preparation_actif: () => ({ partir: true }),
    actif: () => (Math.random() < 0.6 ? { trouve: true } : { passer: true }),
    repondre: (vue) => (vue.estValideur ? { valider: Math.random() < 0.8 } : undefined),
  },
  'wiki-course': { course: () => (Math.random() < 0.8 ? { aller: `Article ${entier(1, 30)}` } : { retour: true }) },
  chapeau: {
    saisie: () => (Math.random() < 0.5 ? { piocher: true } : { mots: ['Pomme', 'Sirène', 'Le 14 juillet'] }),
    preparation_actif: () => ({ partir: true }),
    faire_deviner: () => (Math.random() < 0.8 ? { trouve: true } : { passer: true }),
  },
  'cherche-trouve': { recherche: () => ({ x: entier(0, 3600), y: entier(0, 2400) }) },
  ...robotsNouveaux,
};

const N_IMPORTE_QUOI = [
  null, undefined, -1, NaN, 1e9, '', 'x'.repeat(5000), [], {}, [null], { valide: true }, { action: 'stop' },
  { joueur: 'inconnu' }, { mot: null }, { traits: [null] }, { __proto__: null }, true, { lat: 'a' }, { index: -1 }, { ordre: [9, 9] },
];

const fauxWikipedia = async (adresse) => ({
  ok: true,
  json: async () => (String(adresse).includes('/summary/')
    ? { type: 'standard', extract: 'Un article.', titles: { normalized: 'Article 1' } }
    : { query: { pages: [{ ns: 0, title: new URL(adresse).searchParams.get('titles'), links: Array(25).fill({ title: 'x' }) }] } }),
});

// Blind test mix : la TV annonce les extraits chargés, et parfois un extrait en échec.
function chargerExtraits(salle, mode) {
  if (salle.etat !== 'partie' || !mode.recevoirExtraits || salle.etatMode.format !== 'mix') return;
  const ids = salle.etatMode.questions[salle.etatMode.indexQuestion].map((chanson) => chanson.id);
  const echec = Math.random() < 0.1 ? [ids[0]] : [];
  mode.recevoirExtraits(salle, { numero: salle.etatMode.indexQuestion + 1, prets: ids.filter((id) => !echec.includes(id)), echecs: echec });
}

function verifierSalle(salle) {
  for (const joueur of salle.joueurs) {
    if (!Number.isInteger(joueur.score) || joueur.score < 0) throw new Error(`score impossible : ${joueur.pseudo} ${joueur.score}`);
  }
}

// Des options au hasard, comme le ferait un hôte curieux : longueurs et temps proposés.
function choisirOptions(salle, mode) {
  const vue = mode.vueReglages?.(salle);
  if (!vue?.valeurs || Math.random() < 0.3) return;
  const { longueurs, temps } = vue.options ?? {};
  const essai = mode.validerReglages({
    ...vue.valeurs,
    ...(longueurs && { longueur: auHasard(longueurs).id }),
    ...(temps && { temps: auHasard(temps).id }),
    ...(salle.mode === 'blind-test' && Math.random() < 0.5 && { format: 'mix' }),
    ...(salle.mode === 'wiki-course' && Math.random() < 0.5 && { format: 'manches' }),
  });
  if (essai) salle.reglagesMode[salle.mode] = essai;
}

// Joue une partie entière. capturer(cle, vue) reçoit chaque écran de TV et de téléphone rencontré.
// turbulences à false : personne ne part, pas de pause, pas de message absurde.
export async function jouerPartie(idMode, nombreJoueurs, graine, { turbulences = true, capturer = null, options = null } = {}) {
  const vraiHasard = Math.random;
  const vraieHeure = Date.now;
  let heure = vraieHeure();
  Math.random = creerHasard(graine);
  Date.now = () => heure;
  const remettreWikipedia = remplacerChercher(fauxWikipedia);
  const mode = modes[idMode];
  const salle = creerSalle(`tv-${graine}`);
  try {
    for (let i = 0; i < nombreJoueurs; i++) {
      heure += 1;
      ajouterJoueur(salle, PSEUDOS[i], `robot-${graine}-${i}`);
    }
    salle.mode = idMode;
    salle.formatValide = true;
    if (options) salle.reglagesMode[idMode] = options;
    else choisirOptions(salle, mode);
    demarrerPartie(salle);

    const synchroniser = async () => {
      if (salle.etat === 'partie') await mode.synchroniser?.(salle, () => { if (salle.etat === 'partie') mode.verifierFinAnticipee(salle); });
    };
    const photographier = () => {
      verifierSalle(salle);
      const tv = JSON.parse(JSON.stringify(vueTv(salle)));
      if (salle.etat === 'partie') capturer?.('tv', `${idMode}-${tv.etatMode.phase}`, tv);
      if (salle.etat === 'podium') capturer?.('tv', `${idMode}-podium`, tv);
      for (const joueur of salle.joueurs.filter((j) => j.connecte)) {
        const vue = JSON.parse(JSON.stringify(vueJoueur(salle, joueur)));
        if (salle.etat === 'partie') capturer?.('joueur', `${idMode}-${vue.ecran}`, vue);
      }
    };

    let etapes = 0;
    while (salle.etat === 'partie') {
      etapes += 1;
      if (etapes > ETAPES_MAX) throw new Error(`partie bloquée en phase « ${salle.etatMode.phase} »`);
      await synchroniser();
      chargerExtraits(salle, mode);
      photographier();
      await jouerUnTour(salle, mode, turbulences, synchroniser);
      photographier();
      if (salle.etat !== 'partie') break;

      // Le temps passe : parfois un peu, parfois jusqu'à la fin du chrono.
      const fin = mode.echeance(salle);
      if (fin === null || fin === undefined) {
        heure += entier(200, 3000);
        if (Math.random() < 0.4) mode.suivant(salle);
        continue;
      }
      const reste = Math.max(0, fin - heure);
      if (Math.random() < 0.35) {
        heure += reste;
        mode.avancer(salle);
      } else heure += Math.floor(reste * Math.random() * 0.5);
      if (Math.random() < 0.05) mode.suivant(salle);
    }
    photographier();
    if (salle.etat !== 'podium') throw new Error(`fin inattendue : ${salle.etat}`);
    passerApresPodium(salle);
    photographier();
    return { etapes, scores: salle.joueurs.map((joueur) => joueur.score) };
  } catch (cause) {
    throw new Error(`${idMode}, ${nombreJoueurs} joueurs, graine ${graine} : ${cause.message}`, { cause });
  } finally {
    fermerSalle(salle);
    remettreWikipedia();
    Math.random = vraiHasard;
    Date.now = vraieHeure;
  }

  async function jouerUnTour() {
    for (const joueur of [...salle.joueurs]) {
      if (salle.etat !== 'partie') return;
      if (turbulences) perturber(joueur);
      if (salle.etat !== 'partie' || !joueur.connecte || Math.random() < 0.3) continue;
      const vue = vueJoueur(salle, joueur);
      const contenu = robots[idMode]?.[vue.ecran]?.(vue, salle);
      if (contenu?.direct) mode.recevoirDirect(salle, joueur.id, contenu.direct);
      else if (contenu !== undefined) envoyer(joueur, contenu);
      heure += entier(1, 60);
      if (salle.etat === 'partie' && mode.synchroniser) await synchroniserIci();
    }
  }

  async function synchroniserIci() {
    await mode.synchroniser(salle, () => { if (salle.etat === 'partie') mode.verifierFinAnticipee(salle); });
  }

  function envoyer(joueur, contenu) {
    if (mode.enregistrerReponse(salle, joueur.id, contenu)) mode.verifierFinAnticipee(salle);
  }

  // L'hôte exclut quelqu'un, qui revient parfois aussitôt sous un nouvel id.
  function exclure(joueur) {
    if (!exclureJoueur(salle, joueur.id)) return;
    if (Math.random() < 0.3) ajouterJoueur(salle, joueur.pseudo, `robot-${graine}-retour-${heure}`);
  }

  function perturber(joueur) {
    if (Math.random() < 0.03) envoyer(joueur, auHasard(N_IMPORTE_QUOI));
    if (salle.etat === 'partie' && Math.random() < 0.03) mode.recevoirDirect?.(salle, joueur.id, auHasard(N_IMPORTE_QUOI));
    if (salle.etat !== 'partie') return;
    if (Math.random() < 0.02) {
      // Il reste toujours au moins un joueur, sinon personne ne peut finir la partie.
      if (joueur.connecte && salle.joueurs.filter((j) => j.connecte).length > 1) {
        joueur.connecte = false;
        if (salle.hoteId === joueur.id) transfererHote(salle);
        mode.verifierFinAnticipee(salle);
      }
    } else if (!joueur.connecte && !joueur.exclu && Math.random() < 0.2) joueur.connecte = true;
    if (Math.random() < 0.006) exclure(joueur);
    if (salle.etat === 'partie' && Math.random() < 0.01 && mettreEnPause(salle)) {
      vueTv(salle);
      heure += entier(1000, 100000);
      if (Math.random() < 0.3) exclure(auHasard(salle.joueurs));
      vueTv(salle);
      reprendrePartie(salle);
    }
  }
}

if (import.meta.url === pathToFileURL(process.argv[1]).href) {
  const parties = Number(process.argv[2]) || 5;
  const demandes = process.argv[3] ? [process.argv[3]] : Object.keys(modes);
  const afficher = console.log;
  console.log = () => {};
  for (const idMode of demandes) {
    const debut = performance.now();
    let etapes = 0;
    for (let nombre = modes[idMode].joueursMin; nombre <= 10; nombre++) {
      for (let graine = 1; graine <= parties; graine++) etapes += (await jouerPartie(idMode, nombre, graine * 100 + nombre)).etapes;
    }
    afficher(`✔ ${idMode} : ${(11 - modes[idMode].joueursMin) * parties} parties, ${etapes} étapes, ${Math.round(performance.now() - debut)} ms`);
  }
}
