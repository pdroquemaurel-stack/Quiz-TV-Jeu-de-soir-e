# Tranche 51 : exclure un joueur

Demandée par Paul le 29/12/2026 et faite en autonomie : les choix sont ceux de Claude, à revoir après le test.

## Ce que voit l'hôte

- **Hors d'une partie** (salle d'attente, roue, explication, podium, plateau, cérémonie) : « ☰ Menu » en haut de son téléphone, puis « Exclure un joueur », ouvre la liste des joueurs, chacun avec « Exclure ».
- **Pendant une partie** : la même liste, depuis le menu de pause (« Exclure un joueur »). L'en-tête est déjà plein, et la pause laisse le temps de confirmer.
- Une confirmation à chaque fois. Si le jeu n'a plus assez de joueurs, elle prévient qu'on passera au podium.
- Un joueur déconnecté peut être exclu aussi. L'hôte ne peut pas s'exclure.

## Ce que voit le joueur exclu

- Son téléphone revient à l'écran de connexion, avec « L'hôte t'a retiré de la salle. Tu peux revenir, si on te pardonne. »
- Il ne revient jamais tout seul : ni après une coupure, ni en rechargeant la page, même si son téléphone était éteint au moment de l'exclusion (la salle garde l'id et la clé des exclus, et les refuse avec l'erreur `exclu`).
- « Entrer » le fait revenir en **nouveau joueur** : 0 point, sans médaille ni accessoire. Son ancien pseudo est libre.

## Règles

- `hote:exclure` (`joueurId`), vérifié côté serveur : hôte seulement.
- Hors d'une partie, le joueur quitte la salle tout de suite. **Pendant une partie**, il est marqué `exclu` et retiré au podium : les modes peuvent encore écrire son pseudo. Il ne compte plus dans le classement, les points, les médailles, les commentaires ni les votes à venir.
- **Minimum de joueurs** : si les joueurs restants (connectés ou non) passent sous le minimum du mode, la partie s'arrête et on passe au podium avec les scores du moment.
- **Pendant une pause**, le jeu ne réagit qu'à la reprise.
- À la cérémonie, si le grand gagnant est exclu, le titre passe au suivant.

## Ce que fait chaque mode (`exclure` du contrat, facultatif)

Sans cette fonction, un mode traite l'exclu comme un joueur déconnecté : il n'est plus attendu, et la manche se termine s'il était le dernier.

| Mode | Joueur clé exclu |
|---|---|
| Blind test | Maître : la manche est révélée, la suivante passe au maître suivant |
| Le chapeau | Joueur actif, ou coéquipier du dernier de l'équipe : le tour s'arrête, les mots trouvés comptent. Équipes rééquilibrées avant le tour suivant |
| Qui suis-je ? | Joueur actif : son tour s'arrête, ses autres tours sont sautés. Valideur : un autre valide |
| Le défi des enchères | Enchérisseur : l'enchère repart à 1. Défi adjugé : on passe au suivant, sans points. Arbitre : remplacé |
| Menteur | Il part avec ses dés, tout le monde relance |
| Undercover | Éliminé, son rôle est montré. Un vote en cours recommence, et un camp peut avoir gagné. Mister White exclu ne propose pas de mot |
| Le village endormi | Éliminé, sa carte est montrée. Les choix qui le visaient sont effacés, un camp peut avoir gagné. Un chasseur exclu ne tire pas |
| Deux vérités, un mensonge | Ses phrases ne passent pas |
| Le mot interdit | Orateur : au suivant. Censeur : plus de censeur pour ce tour |
| Qui de nous ? | On ne peut plus voter pour lui, ceux qui l'avaient fait revotent |
| Dessine et devine | Dessinateur : comme un départ, au suivant |

*Test : exclure un joueur en salle d'attente, puis pendant un jeu (le joueur actif de Qui suis-je ?), puis au plateau. À chaque fois, son téléphone revient à l'accueil, le jeu continue, et il peut revenir avec 0 point.*
