// Écrans d'Undercover sur la TV. Les outils communs (pastille, chrono…) viennent de tv.js.
// La TV ne reçoit aucun mot avant la fin de la manche, ni le rôle d'un joueur encore en jeu.

const NOMS_ROLES = { civil: 'civil', undercover: 'undercover', mister_white: 'Mister White' };

function joueurUndercover(salle, id) {
  return salle.joueurs.find((joueur) => joueur.id === id);
}

function afficherNumeroUndercover(idElement, etatMode) {
  const { manche, totalManches, tour } = etatMode;
  document.getElementById(idElement).textContent = `Manche ${manche}/${totalManches} · Tour ${tour}`;
}

// « Paul », « Paul et Léa », « Paul, Léa et Sam ».
function listerPseudos(pseudos, liaison = 'et') {
  if (pseudos.length <= 1) return pseudos.join('');
  return `${pseudos.slice(0, -1).join(', ')} ${liaison} ${pseudos[pseudos.length - 1]}`;
}

function texteComposition({ undercovers, misterWhite }) {
  const intrus = `${undercovers} undercover${undercovers > 1 ? 's' : ''}`;
  return `${misterWhite ? `${intrus} et 1 Mister White` : intrus} parmi vous. Méfiance.`;
}

// Étiquette d'un joueur avec son rôle, une fois celui-ci public.
function etiquetteRole(joueur, role) {
  const element = etiquetteJoueur(joueur, false);
  element.append(texte('uc-role', NOMS_ROLES[role]));
  return element;
}

function afficherDescriptionUndercover(salle, nouvelleEtape) {
  const { ordreParole, elimines, composition } = salle.etatMode;
  if (nouvelleEtape) sonner('etape');
  afficherNumeroUndercover('uc-numero-description', salle.etatMode);
  document.getElementById('uc-composition').textContent = texteComposition(composition);
  document.getElementById('uc-ordre').replaceChildren(...ordreParole.map((id, index) => {
    const joueur = joueurUndercover(salle, id);
    const element = document.createElement('li');
    element.append(texte('rang', `${index + 1}.`), pastille(joueur.couleur), texte('pseudo', joueur.pseudo));
    griserSiDeconnecte(element, joueur);
    return element;
  }));
  document.getElementById('uc-bloc-elimines').hidden = elimines.length === 0;
  document.getElementById('uc-elimines').replaceChildren(
    ...elimines.map(({ id, role }) => etiquetteRole(joueurUndercover(salle, id), role)),
  );
}

function afficherVoteUndercover(salle, nouvelleEtape) {
  const { departage, ontVote, elimines } = salle.etatMode;
  if (nouvelleEtape) {
    afficherNumeroUndercover('uc-numero-vote', salle.etatMode);
    const pseudos = (departage ?? []).map((id) => joueurUndercover(salle, id).pseudo);
    document.getElementById('uc-titre-vote').textContent = departage
      ? `Départage : ${listerPseudos(pseudos, 'ou')} ?`
      : 'Qui éliminer ? Choisissez bien. Ou pas.';
  }
  afficherAttenteReponses(salle, nouvelleEtape, {
    barre: 'uc-barre-temps', chrono: 'uc-chrono', pastilles: 'uc-ont-vote',
  }, ontVote, salle.joueurs.filter((joueur) => !elimines.some(({ id }) => id === joueur.id)));
}

const REVELATIONS = {
  civil: 'Rôle : civil. Une erreur judiciaire.',
  undercover: 'Rôle : undercover. Bien vu, pour une fois.',
  mister_white: "C'était Mister White. Il bluffait mal.",
};

// Sans éliminé (égalité, aucun vote), pas de son : le vote ou le tour suivant joue le sien.
function afficherEliminationUndercover(salle, nouvelleEtape) {
  const {
    elimine, exAequo, departage, votes,
  } = salle.etatMode;
  if (nouvelleEtape && elimine) sonner('revelation');
  const pseudoDe = (id) => joueurUndercover(salle, id).pseudo;
  afficherNumeroUndercover('uc-numero-elimination', salle.etatMode);
  const verdict = document.getElementById('uc-verdict');
  const detail = document.getElementById('uc-detail');
  if (elimine) {
    const joueur = joueurUndercover(salle, elimine.id);
    verdict.replaceChildren(pastille(joueur.couleur), ` ${joueur.pseudo} sort. Dignement.`);
    detail.textContent = REVELATIONS[elimine.role];
  } else if (departage) {
    verdict.textContent = 'Égalité. Évidemment.';
    detail.textContent = `Vote de départage entre ${listerPseudos(departage.map(pseudoDe))}`;
  } else {
    verdict.textContent = 'Personne ne sort. Quelle indécision.';
    detail.textContent = exAequo.length > 1 ? 'Encore une égalité. Vous le faites exprès.' : 'Aucun vote. Vous dormez ?';
  }
  document.getElementById('uc-votes').replaceChildren(...votes.map(({ votant, cible }) => {
    const element = document.createElement('li');
    const de = joueurUndercover(salle, votant);
    const pour = joueurUndercover(salle, cible);
    element.append(pastille(de.couleur), texte('pseudo', de.pseudo), texte('fleche', '→'),
      pastille(pour.couleur), texte('pseudo', pour.pseudo));
    return element;
  }));
}

function afficherDevinetteUndercover(salle, nouvelleEtape) {
  const { devinette, tempsRestantMs } = salle.etatMode;
  if (nouvelleEtape) sonner('etape');
  const joueur = joueurUndercover(salle, devinette.misterWhite);
  afficherNumeroUndercover('uc-numero-devinette', salle.etatMode);
  document.getElementById('uc-mister-white').replaceChildren(
    pastille(joueur.couleur), ` ${joueur.pseudo} était Mister White !`,
  );
  const chrono = document.getElementById('uc-chrono-devinette');
  chrono.hidden = devinette.resultatConnu;
  const proposition = document.getElementById('uc-proposition');
  const resultat = document.getElementById('uc-resultat-devinette');
  // Le résultat arrive dans la même étape : on le repère à son apparition à l'écran.
  if (resultat.hidden && devinette.resultatConnu) sonner(devinette.trouve ? 'victoire' : 'rate');
  resultat.hidden = !devinette.resultatConnu;
  if (!devinette.resultatConnu) {
    lancerChrono(chrono, tempsRestantMs);
    proposition.textContent = 'Recherche en cours… On retient son souffle.';
    return;
  }
  proposition.textContent = devinette.proposition
    ? `Proposition : « ${devinette.proposition} »`
    : 'Pas de proposition. Stratégie audacieuse.';
  resultat.textContent = devinette.trouve ? 'Trouvé. Chapeau.' : 'Raté. Ça arrive.';
  resultat.classList.toggle('trouve', devinette.trouve);
}

const GAGNANTS = {
  civils: 'Les civils gagnent. L\'honnêteté paie, parfois.',
  infiltres: 'Les infiltrés gagnent. Vous ne vous méfiez de rien.',
  mister_white: 'Mister White gagne. Sans mot, et sans honte.',
};

function afficherFinMancheUndercover(salle, nouvelleEtape) {
  const {
    gagnant, motCivils, motUndercover, roles, classement,
  } = salle.etatMode;
  if (nouvelleEtape) sonner('victoire');
  afficherNumeroUndercover('uc-numero-fin', salle.etatMode);
  document.getElementById('uc-gagnant').textContent = GAGNANTS[gagnant];
  document.getElementById('uc-mot-civils').textContent = motCivils;
  document.getElementById('uc-mot-undercover').textContent = motUndercover;
  const infiltres = Object.keys(roles).filter((id) => roles[id] !== 'civil');
  document.getElementById('uc-infiltres').replaceChildren(
    ...infiltres.map((id) => etiquetteRole(joueurUndercover(salle, id), roles[id])),
  );
  document.getElementById('uc-classement').replaceChildren(
    ...classement.map((ligne) => ligneClassement(ligne, true)),
  );
}

// « Manches gagnées : civils 2, infiltrés 1 », Mister White seulement s'il a gagné.
function completerPodiumUndercover(salle) {
  const { victoires } = salle.etatMode;
  const morceaux = [`civils ${victoires.civils}`, `infiltrés ${victoires.infiltres}`];
  if (victoires.misterWhite > 0) morceaux.push(`Mister White ${victoires.misterWhite}`);
  const ligne = document.getElementById('plus-designe');
  const detail = document.createElement('strong');
  detail.textContent = morceaux.join(', ');
  ligne.replaceChildren('Manches gagnées : ', detail);
  ligne.hidden = false;
}

modesTv.undercover = {
  description: afficherDescriptionUndercover,
  vote: afficherVoteUndercover,
  elimination: afficherEliminationUndercover,
  devinette: afficherDevinetteUndercover,
  fin_manche: afficherFinMancheUndercover,
  completerPodium: completerPodiumUndercover,
};
