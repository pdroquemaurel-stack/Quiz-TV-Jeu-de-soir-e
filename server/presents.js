// Un joueur exclu pendant une partie reste dans salle.joueurs jusqu'au podium, marqué « exclu » :
// les modes peuvent encore écrire son pseudo (tour en cours, équipe…). Il ne compte plus nulle
// part ailleurs : classement, points, scores à corriger (docs/exclure-un-joueur.md).
export const joueursPresents = (salle) => salle.joueurs.filter((joueur) => !joueur.exclu);
