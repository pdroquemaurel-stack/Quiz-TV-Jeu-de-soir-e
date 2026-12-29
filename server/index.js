import express from 'express';
import { createServer } from 'node:http';
import { networkInterfaces } from 'node:os';
import { fileURLToPath, pathToFileURL } from 'node:url';
import QRCode from 'qrcode';
import { Server } from 'socket.io';
import { lienExtrait, tirerEssai } from './extraits.js';
import { journaliser, journaliserErreur } from './journal.js';
import { banqueNuancier } from './modes/nuancier.js';
import {
  ajouterJoueur, changerFormat, choisirMode, configurerFormat, creerSalle, deconnecterJoueur,
  deconnecterTv, demarrerPartie, erreur, estExclu, exclureJoueur, mettreEnPause, modifierScore, nouvelleAventure, passerApresPodium, peutLancer,
  avancerAnnonce, choisirAnimal, ouvrirCeremonie, peutRejouer, reconnecterJoueur, reglerMode, reconnecterTv, reprendrePartie, statistiques, synchroniserMinuteur, terminerPartie,
  trouverHoteParSocket, trouverJoueurParSocket, trouverSalle, trouverSalleParTv, validerFormat,
} from './salles.js';
import {
  basculerExclusion, lancerAvecAnnonce, marquerPret, relancerRoue, retenirAnnonce,
  tournerRoue, verifierPrets,
} from './annonce.js';
import { etapeCourante, vueJoueur, vueTv } from './vues.js';
import { porterAccessoire } from './accessoires.js';
import { reglerAmbiance } from './ambiance.js';
import { observer } from './commentaires.js';
import { modes } from './modes/index.js';

// Autant que dans public/commun/reactions.js.
const NOMBRE_REACTIONS = 6;
const dossierPublic = fileURLToPath(new URL('../public', import.meta.url));
const dossierData = fileURLToPath(new URL('../data', import.meta.url));

// Par défaut, l'IP du PC sur le Wi-Fi, pour que les téléphones puissent l'ouvrir.
function urlPublique(port) {
  if (process.env.URL_PUBLIQUE) return process.env.URL_PUBLIQUE.replace(/\/$/, '');
  const adresses = Object.values(networkInterfaces()).flat();
  const ipLocale = adresses.find((a) => a.family === 'IPv4' && !a.internal);
  return `http://${ipLocale ? ipLocale.address : 'localhost'}:${port}`;
}

export function demarrerServeur(port) {
  const app = express();
  const serveurHttp = createServer(app);
  // Une coupure réelle (4G perdue, écran verrouillé) est détectée en 20 s au plus,
  // au lieu de 45 s avec les réglages par défaut.
  const io = new Server(serveurHttp, { pingInterval: 10000, pingTimeout: 10000 });
  // Visible dans /sante : si l'heure change, le serveur a redémarré.
  const demarreA = new Date().toISOString();

  const lienJoueur = (code) => `${urlPublique(serveurHttp.address().port)}/joueur?code=${code}`;

  // Dernier état journalisé de chaque salle : une ligne à chaque changement.
  const etatsJournalises = new Map();

  function journaliserEtat(salle) {
    if (etatsJournalises.get(salle.code) === salle.etat) return;
    etatsJournalises.set(salle.code, salle.etat);
    journaliser(salle.code, salle.etat === 'partie' ? `partie ${salle.mode} lancée` : salle.etat);
  }

  function diffuser(salle) {
    journaliserEtat(salle);
    observer(salle, etapeCourante(salle));
    synchroniserMinuteur(salle, diffuser);
    // Un mode qui attend une réponse extérieure (Wikipédia pour la Wiki course) la lance ici.
    if (salle.etat === 'partie') {
      modes[salle.mode].synchroniser?.(salle, relancer)
        .catch((erreurImprevue) => journaliserErreur(`synchroniser ${salle.mode}`, erreurImprevue));
    }
    if (salle.tvSocketId) {
      io.to(salle.tvSocketId).emit('salle:etat', { ...vueTv(salle), urlJoueur: lienJoueur(salle.code) });
    }
    for (const joueur of salle.joueurs) {
      if (joueur.connecte) io.to(joueur.socketId).emit('joueur:etat', vueJoueur(salle, joueur));
    }
  }

  // La réponse extérieure attendue par le mode est arrivée et a changé l'état. Pendant une
  // pause, la fin anticipée est vérifiée à la reprise.
  function relancer(salle) {
    if (trouverSalle(salle.code) !== salle || salle.etat !== 'partie') return;
    if (!salle.pause) modes[salle.mode].verifierFinAnticipee(salle);
    diffuser(salle);
  }

  // Le jeu a pu démarrer directement : on journalise alors ses tirages.
  function apresAnnonce(salle) {
    if (salle.etat === 'partie') journaliserTirages(salle);
    diffuser(salle);
  }

  function journaliserTirages(salle) {
    const choix = modes[salle.mode].vueReglages?.(salle).resume;
    journaliser(salle.code, `tirages${choix ? ` [${choix}]` : ''} : ${salle.questionsVues.length} vus dans la salle`);
  }

  // Le journal des tirages permet de vérifier à l'œil qu'aucun contenu ne se répète.
  // Il lit questionsVues, commune à tous les modes, et jamais etatMode.
  function lancerPartie(salle) {
    const dejaVues = new Set(salle.questionsVues);
    demarrerPartie(salle);
    const nouvelles = salle.questionsVues.filter((id) => !dejaVues.has(id));
    const choix = modes[salle.mode].vueReglages?.(salle).resume;
    journaliser(salle.code, `tirages inédits${choix ? ` [${choix}]` : ''} : ${nouvelles.join(' ')} (${salle.questionsVues.length} vus dans la salle)`);
    diffuser(salle);
  }

  app.get('/tv',(req, res) => res.sendFile('tv/index.html', { root: dossierPublic }));
  app.get('/joueur', (req, res) => res.sendFile('joueur/index.html', { root: dossierPublic }));
  app.get('/animateur.json', (req, res) => res.sendFile('animateur.json', { root: dossierData }));
  app.get('/sante', (req, res) => res.json({ ok: true, ...statistiques(), demarreA }));
  app.get('/qr/:code.svg', async (req, res) => {
    const salle = trouverSalle(req.params.code);
    if (!salle) return res.sendStatus(404);
    const svg = await QRCode.toString(lienJoueur(salle.code), { type: 'svg', margin: 1 });
    res.type('svg').send(svg);
  });
  // Blind test : la TV lit l'extrait directement chez Deezer, avec un lien frais.
  app.get('/extrait/:id', async (req, res) => {
    const lien = await lienExtrait(req.params.id);
    if (!lien) return res.sendStatus(404);
    res.redirect(302, lien);
  });
  // Pour la planche /tv?extraits seulement.
  app.get('/extraits/essai', (req, res) => res.json(tirerEssai()));
  // Pour la planche /tv?nuancier seulement. Les cibles y sont, comme dans le dépôt public.
  app.get('/nuancier/planche', (req, res) => res.json(banqueNuancier));
  app.use(express.static(dossierPublic));

  io.on('connection', (socket) => {
    // Une erreur imprévue dans une action est journalisée : elle ne perd que cette
    // action, jamais le serveur ni les autres salles.
    function surEvenement(nom, action) {
      socket.on(nom, (...donnees) => {
        try {
          action(...donnees);
        } catch (erreurImprevue) {
          journaliserErreur(`événement ${nom}`, erreurImprevue);
        }
      });
    }

    // Sans code ni jeton valides, une nouvelle salle est créée.
    surEvenement('tv:creer', (donnees) => {
      const { code, jetonTv } = donnees ?? {};
      diffuser(reconnecterTv(code, jetonTv, socket.id) ?? creerSalle(socket.id));
    });

    // Blind test mix : la TV dit quels extraits du mix à venir sont chargés ou en échec.
    // Seul le socket de la TV de la salle est écouté ; le mode décide (remplacement…).
    surEvenement('tv:extraits', (donnees) => {
      const salle = trouverSalleParTv(socket.id);
      if (!salle || salle.etat !== 'partie' || !modes[salle.mode].recevoirExtraits?.(salle, donnees)) return;
      diffuser(salle);
    });

    // Un id connu dans la salle, avec sa clé : reconnexion. Sinon : nouveau joueur
    // (une clé fausse mène donc à « Pseudo déjà pris », et le vrai joueur garde sa place).
    surEvenement('joueur:rejoindre', (donnees) => {
      const { code, id, cle, pseudo } = donnees ?? {};
      const salle = trouverSalle(code);
      if (!salle) return socket.emit('erreur', erreur('salle_introuvable'));

      // Ce socket joue déjà dans la salle (double appui sur « Entrer ») : pas de 2e joueur.
      if (trouverJoueurParSocket(socket.id)?.salle === salle) return diffuser(salle);

      // Exclu par l'hôte : ce téléphone doit redemander à entrer, sans son ancien id.
      if (estExclu(salle, id, cle)) return socket.emit('erreur', erreur('exclu'));

      if (!reconnecterJoueur(salle, id, cle, socket.id)) {
        const resultat = ajouterJoueur(salle, pseudo, socket.id);
        if (resultat.erreur) return socket.emit('erreur', resultat.erreur);
      }
      diffuser(salle);
    });

    // « annonce » : passer par l'explication du jeu (le téléphone le demande toujours).
    surEvenement('hote:lancer', (donnees) => {
      const trouve = trouverHoteParSocket(socket.id);
      if (!trouve) return;
      if (!peutLancer(trouve.salle)) return;
      if (!donnees?.annonce) return lancerPartie(trouve.salle);
      if (lancerAvecAnnonce(trouve.salle)) apresAnnonce(trouve.salle);
    });

    // Actions de l'hôte qui ne demandent que de rediffuser l'état.
    for (const [nom, action] of [
      ['hote:roue', tournerRoue],
      ['hote:relancerRoue', relancerRoue],
      ['hote:exclureMode', basculerExclusion],
      ['hote:ceremonie', ouvrirCeremonie],
      ['hote:ambiance', reglerAmbiance],
    ]) {
      surEvenement(nom, (donnees) => {
        const trouve = trouverHoteParSocket(socket.id);
        if (trouve && action(trouve.salle, donnees)) diffuser(trouve.salle);
      });
    }

    surEvenement('joueur:animal', (numero) => {
      const trouve = trouverJoueurParSocket(socket.id);
      if (trouve && choisirAnimal(trouve.salle, trouve.joueur, numero)) diffuser(trouve.salle);
    });

    surEvenement('joueur:accessoire', (id) => {
      const trouve = trouverJoueurParSocket(socket.id);
      if (trouve && porterAccessoire(trouve.salle, trouve.joueur, id)) diffuser(trouve.salle);
    });

    surEvenement('joueur:pret', () => {
      const trouve = trouverJoueurParSocket(socket.id);
      if (trouve && marquerPret(trouve.salle, trouve.joueur.id)) apresAnnonce(trouve.salle);
    });

    // L'hôte ouvre ou referme les options pendant l'explication.
    surEvenement('hote:retenir', (retenir) => {
      const trouve = trouverHoteParSocket(socket.id);
      if (trouve && retenirAnnonce(trouve.salle, retenir)) apresAnnonce(trouve.salle);
    });

    // En salle d'attente, son animal saute sur la TV. Un par seconde au plus.
    let dernierCoucou = 0;
    surEvenement('joueur:coucou', () => {
      const trouve = trouverJoueurParSocket(socket.id);
      if (!trouve || trouve.salle.etat !== 'lobby' || Date.now() - dernierCoucou < 1000) return;
      dernierCoucou = Date.now();
      if (trouve.salle.tvSocketId) io.to(trouve.salle.tvSocketId).emit('tv:coucou', trouve.joueur.id);
    });

    // Une réaction (applaudir, rire…) s'envole sur la TV. Deux par seconde au plus.
    let derniereReaction = 0;
    surEvenement('joueur:reaction', (numero) => {
      const trouve = trouverJoueurParSocket(socket.id);
      if (!trouve || !Number.isInteger(numero) || numero < 0 || numero >= NOMBRE_REACTIONS) return;
      if (trouve.salle.pause || Date.now() - derniereReaction < 500) return;
      derniereReaction = Date.now();
      const { tvSocketId } = trouve.salle;
      if (tvSocketId) io.to(tvSocketId).emit('tv:reaction', { couleur: trouve.joueur.couleur, numero });
    });

    surEvenement('hote:choisirMode', (id) => {
      const trouve = trouverHoteParSocket(socket.id);
      if (!trouve || !choisirMode(trouve.salle, id)) return;
      diffuser(trouve.salle);
    });

    surEvenement('joueur:repondre', (choix) => {
      const trouve = trouverJoueurParSocket(socket.id);
      if (!trouve) return;
      const { salle, joueur } = trouve;
      // Pendant une pause, le jeu est figé : aucune réponse n'est prise.
      if (salle.etat !== 'partie' || salle.pause) return;
      const mode = modes[salle.mode];
      if (!mode.enregistrerReponse(salle, joueur.id, choix)) return;
      mode.verifierFinAnticipee(salle);
      diffuser(salle);
    });

    // Échanges directs, sans rediffuser l'état : les traits d'un dessin en cours, ou un dessin
    // redemandé après un rechargement. Le mode renvoie { tv, moi }, ce qui part à chacun.
    surEvenement('direct', (donnees) => {
      const trouve = trouverJoueurParSocket(socket.id);
      const salle = trouve?.salle ?? trouverSalleParTv(socket.id);
      if (!salle || salle.etat !== 'partie' || (salle.pause && !donnees?.demander)) return;
      const messages = modes[salle.mode].recevoirDirect?.(salle, trouve?.joueur.id ?? null, donnees);
      if (messages?.tv && salle.tvSocketId) io.to(salle.tvSocketId).emit('direct', messages.tv);
      if (messages?.moi) socket.emit('direct', messages.moi);
    });

    surEvenement('hote:configurer', (format) => {
      const trouve = trouverHoteParSocket(socket.id);
      if (!trouve || !configurerFormat(trouve.salle, format)) return;
      diffuser(trouve.salle);
    });

    // « Démarrer » : de l'étape du format à celle du mode.
    surEvenement('hote:validerFormat', () => {
      const trouve = trouverHoteParSocket(socket.id);
      if (!trouve || !validerFormat(trouve.salle)) return;
      diffuser(trouve.salle);
    });

    // Thèmes et difficulté du quiz, en salle d'attente.
    surEvenement('hote:reglerMode', (reglages) => {
      const trouve = trouverHoteParSocket(socket.id);
      if (!trouve || !reglerMode(trouve.salle, reglages)) return;
      diffuser(trouve.salle);
    });

    // Pendant la partie, le « Suivant » du mode. Au podium, le passage au tableau.
    // Le téléphone envoie l'étape qu'il affiche : un « Suivant » d'une étape déjà
    // passée (double appui, chrono écoulé entre-temps) est ignoré.
    surEvenement('hote:suivant', (donnees) => {
      const trouve = trouverHoteParSocket(socket.id);
      if (!trouve) return;
      const { salle } = trouve;
      if (donnees?.etape !== etapeCourante(salle) || salle.pause) return;
      if (salle.etat === 'annonce') {
        avancerAnnonce(salle);
        return apresAnnonce(salle);
      }
      if (salle.etat === 'podium') passerApresPodium(salle);
      else if (salle.etat !== 'partie' || !modes[salle.mode].suivant(salle)) return;
      diffuser(salle);
    });

    surEvenement('hote:pause', () => {
      const trouve = trouverHoteParSocket(socket.id);
      if (!trouve || !mettreEnPause(trouve.salle)) return;
      diffuser(trouve.salle);
    });

    surEvenement('hote:reprendre', () => {
      const trouve = trouverHoteParSocket(socket.id);
      if (!trouve || !reprendrePartie(trouve.salle)) return;
      diffuser(trouve.salle);
    });

    surEvenement('hote:exclure', (joueurId) => {
      const trouve = trouverHoteParSocket(socket.id);
      const exclu = trouve && exclureJoueur(trouve.salle, joueurId);
      if (!exclu) return;
      if (exclu.socketId) io.to(exclu.socketId).emit('erreur', erreur('exclu'));
      // Il était peut-être le dernier à ne pas être « Prêt » : le jeu a alors pu démarrer.
      const enAnnonce = trouve.salle.etat === 'annonce';
      verifierPrets(trouve.salle);
      if (enAnnonce) apresAnnonce(trouve.salle);
      else diffuser(trouve.salle);
    });

    surEvenement('hote:modifierScore', (donnees) => {
      const trouve = trouverHoteParSocket(socket.id);
      if (!trouve || !modifierScore(trouve.salle, donnees)) return;
      diffuser(trouve.salle);
    });

    surEvenement('hote:terminer', () => {
      const trouve = trouverHoteParSocket(socket.id);
      if (!trouve || !terminerPartie(trouve.salle)) return;
      diffuser(trouve.salle);
    });

    // Depuis le tableau : partie suivante. Depuis le grand gagnant : nouvelle aventure.
    surEvenement('hote:rejouer', (donnees) => {
      const trouve = trouverHoteParSocket(socket.id);
      if (!trouve || !peutRejouer(trouve.salle)) return;
      if (donnees?.annonce) {
        if (lancerAvecAnnonce(trouve.salle)) apresAnnonce(trouve.salle);
        return;
      }
      const { salle } = trouve;
      if (salle.etat === 'grandGagnant') nouvelleAventure(salle);
      lancerPartie(salle);
    });

    // Depuis le choix du mode, le tableau ou le grand gagnant : retour au choix du format.
    surEvenement('hote:changerFormat', () => {
      const trouve = trouverHoteParSocket(socket.id);
      if (!trouve || !changerFormat(trouve.salle)) return;
      diffuser(trouve.salle);
    });

    // Un socket remplacé par une reconnexion n'est plus retrouvé : on l'ignore.
    surEvenement('disconnect', () => {
      deconnecterTv(socket.id);
      const trouve = trouverJoueurParSocket(socket.id);
      if (!trouve) return;
      const { salle, joueur } = trouve;
      deconnecterJoueur(salle, joueur, diffuser);
      // Un hôte parti avec les options ouvertes ne doit pas bloquer le jeu.
      if (salle.hoteId === joueur.id) retenirAnnonce(salle, false);
      // Il était peut-être le dernier à ne pas être « Prêt ».
      verifierPrets(salle);
      // Le joueur parti ne doit pas bloquer la manche. Pendant une pause, c'est vérifié à la reprise.
      if (salle.etat === 'partie' && !salle.pause) modes[salle.mode].verifierFinAnticipee(salle);
      diffuser(salle);
    });
  });

  return new Promise((resolve) => {
    serveurHttp.listen(port, '0.0.0.0', () => resolve(serveurHttp));
  });
}

// Démarre le serveur seulement si ce fichier est lancé directement (pas depuis un test).
if (import.meta.url === pathToFileURL(process.argv[1]).href) {
  // Dernier filet : l'erreur complète part dans les logs Render avant l'arrêt.
  process.on('uncaughtException', (erreurFatale) => {
    console.error('[ERREUR FATALE]', erreurFatale);
    process.exit(1);
  });
  // Sans URL_PUBLIQUE, le QR code encoderait l'adresse interne du conteneur Render.
  if (process.env.RENDER && !process.env.URL_PUBLIQUE) {
    console.warn('ATTENTION : URL_PUBLIQUE n\'est pas définie sur Render, le QR code sera inutilisable.');
  }
  if (process.env.RENDER && process.env.MODE_DEV) {
    console.warn('MODE_DEV est défini sur Render : il y est ignoré, tu peux le supprimer.');
  }
  const port = Number(process.env.PORT) || 3000;
  const serveur = await demarrerServeur(port);
  console.log(`Serveur lancé sur http://localhost:${port}`);
  console.log(`Adresse pour les téléphones : ${urlPublique(serveur.address().port)}`);
}
