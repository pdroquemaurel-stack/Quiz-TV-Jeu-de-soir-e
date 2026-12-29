# Mode « Rébus d'emojis » (tranche 55)

Quelques emojis sur la TV, une réponse à taper. Règles tranchées par Claude le 29/12/2026 (travail en autonomie). 2 à 10 joueurs.

## Règles

- 5, **8** ou 12 rébus ; 30, **45** ou 60 s chacun.
- L'hôte coche les catégories : Films, Lieux, Expressions, Personnages, Métiers, À table (**toutes** par défaut). La catégorie du rébus est affichée.
- On essaie **autant de fois qu'on veut**. Raté : « non », ou « tu brûles ! » si on est tout près.
- Deux indices pour tous : à 40 % du temps, la réponse en tirets ; à 70 %, ses initiales.
- **1 000 points** tout de suite, de moins en moins jusqu'à 200 à la dernière seconde. Pas de malus par essai : les indices et le temps suffisent.
- À la révélation, la TV montre aussi jusqu'à trois réponses ratées, avec leur auteur. C'est souvent le meilleur moment.

## Correction

- Ignorés : majuscules, accents, ponctuation, espaces, pluriels, petits mots (le, la, de, un…), et le verbe « avoir » ou « être » en tête d'une expression.
- Fautes permises : aucune jusqu'à 3 lettres, une jusqu'à 7, deux jusqu'à 16, trois au-delà. Deux lettres inversées comptent pour une faute.
- **Jamais de confusion** : un essai plus proche d'un autre rébus du fichier est refusé. « Plombier » ne vaut pas « Pompier ».
- Les nombres doivent être exacts.
- `variantes` : les autres réponses acceptées (titre anglais, féminin d'un métier, « Hollande » pour « Pays-Bas »).

## Contenu : `data/rebus.json`

Plus de 260 rébus, au moins 40 par catégorie, relus un par un. `{ id, categorie, emojis, reponse, variantes }`.

- 2 à 5 emojis, **antérieurs à 2019** (Emoji 11 au plus) : le navigateur du Mi TV Stick n'a pas toujours les suivants.
- Ni drapeau (Windows n'en affiche pas), ni emoji composé de plusieurs autres : ils se cassent en morceaux sur un vieil appareil.
- `node scripts/verifier-rebus.js` contrôle tout cela, le minimum de 30 par catégorie, et qu'aucun rébus n'accepte la réponse d'un autre.

## Technique

- La réponse ne quitte pas le serveur avant la révélation, sauf ce que montrent les indices. Le téléphone de celui qui a trouvé n'affiche que son propre texte.
- Les rébus pas encore vus dans la soirée sortent d'abord.
- Aucun rôle clé : un joueur exclu ou déconnecté n'est plus attendu.

## Test sur Render

1. Une partie de 5 rébus, toutes catégories. Taper une réponse avec une faute et sans article : elle est acceptée.
2. Taper n'importe quoi : « non », et on peut recommencer.
3. Attendre les deux indices sur la TV et le téléphone.
4. Sur le stick : tous les emojis s'affichent-ils (aucun carré vide) ?
