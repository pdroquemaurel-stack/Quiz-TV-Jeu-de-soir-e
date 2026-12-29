# Mode « La suite infernale » (tranche 53)

La TV joue une suite de couleurs et de notes, qui s'allonge à chaque manche. Chacun la refait sur son téléphone. Règles tranchées par Claude le 29/12/2026 (travail en autonomie). 2 à 10 joueurs.

## Règles

- 5, **8** ou 12 manches ; 10, **15** ou 20 s pour refaire la suite.
- La première suite a 3 couleurs. À chaque manche, la TV rejoue la même avec **une couleur de plus**, un peu plus vite (de 0,8 s à 0,44 s par couleur).
- **Personne n'est éliminé** : on se trompe, on attend, on rejoue à la manche suivante. En soirée, sortir un joueur dès la deuxième manche serait triste.
- Si **personne** n'a refait la suite, elle repart à 3 couleurs : sinon, toutes les manches suivantes seraient perdues.
- Jamais trois fois la même couleur d'affilée : on ne saurait plus les compter.

| Résultat | Points |
|---|---|
| Suite entière | 100 par couleur, plus jusqu'à 50 par couleur pour la vitesse |
| Erreur, ou trop lent | 20 par couleur juste avant l'arrêt |

## Couleurs et formes

Rouge ▲, bleu ◆, jaune ●, vert ■ : les formes du quiz, avec la même place sur la TV et sur le téléphone. Chaque couleur a aussi sa note. On peut donc jouer sans voir les couleurs, ou sans le son.

## Technique

- **Le serveur** tire la suite et vérifie chaque touche (`joueur:repondre` avec `{ couleur, place }`). La place évite qu'un double envoi compte deux fois.
- **Secret** : les téléphones ne reçoivent jamais la suite avant la révélation. La TV la reçoit pendant l'écoute, puis plus du tout pendant que les joueurs la refont.
- La TV reçoit le temps déjà écoulé : après une pause ou un rechargement, elle reprend la suite au bon endroit.
- Un téléphone qui se reconnecte reprend à la touche où il en était.
- Pas de musique de fond dans ce jeu : il faut entendre les notes.
- Un joueur exclu n'est plus attendu ; aucun joueur n'a de rôle clé.

## Test sur Render

1. Une partie de 5 manches à deux téléphones. La suite s'allonge et commence toujours pareil.
2. Se tromper exprès : le téléphone dit « Raté » et combien on en avait.
3. Se tromper tous les deux : la suite suivante repart à 3 couleurs.
4. Recharger la page du téléphone au milieu d'une suite : on reprend au même endroit.
5. Sur le stick : les notes tombent-elles bien en même temps que les couleurs ?
