// Ce que Barnabé remarque pendant une partie : un nouveau premier, une série, un zéro général…
// Logique pure, commune à tous les modes : on compare seulement les scores d'avant et d'après,
// rien ici ne lit etatMode. La phrase, elle, est choisie par la TV (data/animateur.json).

import { joueursPresents } from './presents.js';

const SERIE_MIN = 3;

function rangs(scores) {
  const valeurs = Object.values(scores);
  return Object.fromEntries(Object.entries(scores)
    .map(([id, score]) => [id, 1 + valeurs.filter((autre) => autre > score).length]));
}

// Tout ce qu'il y aurait à dire, du plus fort au plus faible.
function constats(joueurs, avant, apres, series) {
  const gains = Object.fromEntries(joueurs.map(({ id }) => [id, apres[id] - (avant[id] ?? 0)]));
  const rangsAvant = rangs(Object.fromEntries(joueurs.map(({ id }) => [id, avant[id] ?? 0])));
  const rangsApres = rangs(apres);
  const premiers = joueurs.filter(({ id }) => rangsApres[id] === 1);
  const premier = premiers.length === 1 ? premiers[0] : null;
  const premierePartie = Object.values(avant).every((score) => score === 0);
  const liste = [];

  if (premier && !premierePartie && rangsAvant[premier.id] !== 1) {
    liste.push({ moment: 'nouveauLeader', joueur: premier });
  }
  if (!premierePartie) {
    const montee = ({ id }) => rangsAvant[id] - rangsApres[id];
    const meilleur = [...joueurs].sort((a, b) => montee(b) - montee(a))[0];
    if (montee(meilleur) >= 2) liste.push({ moment: 'remontee', joueur: meilleur, places: montee(meilleur) });
  }
  if (joueurs.length > 1 && joueurs.every(({ id }) => gains[id] > 0)) liste.push({ moment: 'tousJustes' });

  const enSerie = [...joueurs].sort((a, b) => Math.abs(series[b.id]) - Math.abs(series[a.id]))
    .find(({ id }) => Math.abs(series[id]) >= SERIE_MIN);
  if (enSerie) {
    const longueur = series[enSerie.id];
    liste.push({ moment: longueur > 0 ? 'serie' : 'serieRatee', joueur: enSerie, serie: Math.abs(longueur) });
  }

  if (premier && joueurs.length > 1) {
    const deuxieme = Math.max(...joueurs.filter((joueur) => joueur !== premier).map(({ id }) => apres[id]));
    const ecart = (apres[premier.id] - deuxieme) / apres[premier.id];
    if (ecart > 0.4 && !premierePartie) liste.push({ moment: 'echappee', joueur: premier });
    if (ecart < 0.05) liste.push({ moment: 'serre', joueur: premier });
  }
  return liste;
}

// À appeler avant chaque diffusion. etape : « partie:revelation:3 » (vues.js). Une révélation où
// aucun score ne bouge est un zéro général. Renvoie le commentaire de l'écran affiché, ou null.
export function observer(salle, etape) {
  if (salle.etat !== 'partie') {
    salle.suivi = null;
    return null;
  }
  const joueurs = joueursPresents(salle);
  const scores = Object.fromEntries(joueurs.map(({ id, score }) => [id, score]));
  // Une correction de score par l'hôte n'est pas un exploit.
  if (!salle.suivi || salle.pause) {
    salle.suivi = { scores, series: salle.suivi?.series ?? {}, etape, dernier: salle.suivi?.dernier ?? null, numero: salle.suivi?.numero ?? 0 };
    return salle.suivi.dernier;
  }
  const { suivi } = salle;
  if (suivi.etape !== etape) suivi.dernier = null;
  const revelee = /:revelation:/.test(etape) && suivi.etape !== etape;
  suivi.etape = etape;
  const aBouge = joueurs.some(({ id, score }) => score !== (suivi.scores[id] ?? 0));
  if (!aBouge && !revelee) return suivi.dernier;

  for (const { id, score } of joueurs) {
    const serie = suivi.series[id] ?? 0;
    const marque = score > (suivi.scores[id] ?? 0);
    suivi.series[id] = marque ? Math.max(serie, 0) + 1 : Math.min(serie, 0) - 1;
  }
  const trouves = aBouge
    ? constats(joueurs, suivi.scores, scores, suivi.series)
    : [{ moment: 'tousRates' }];
  suivi.scores = scores;
  // Jamais deux fois de suite le même constat : Barnabé radote déjà assez.
  const choisi = trouves.find(({ moment }) => moment !== suivi.precedent);
  suivi.precedent = choisi?.moment;
  suivi.numero++;
  suivi.dernier = choisi ? {
    numero: suivi.numero,
    moment: choisi.moment,
    pseudo: choisi.joueur?.pseudo ?? '',
    couleur: choisi.joueur?.couleur ?? null,
    places: choisi.places ?? 0,
    serie: choisi.serie ?? 0,
  } : null;
  return suivi.dernier;
}
