# Mode « Dessine et devine » (tranche 39)

Demandé par Paul le 29/12/2026, règles tranchées par Claude (travail en autonomie). 3 à 10 joueurs.

## Règles

- Chacun dessine à son tour (1, 2 ou 3 fois, option de l'hôte). L'ordre est tiré au sort.
- **Choix** (15 s) : le dessinateur voit trois mots, un facile, un moyen, un difficile. Sans réponse, le facile.
- **Dessin** (60, 80 ou 120 s) : il dessine sur son téléphone, la TV montre les traits en direct. Outils : crayon, pot de peinture, gomme, 5 tailles, 16 couleurs, annuler, tout effacer.
- La TV et les téléphones affichent le **nombre de lettres**, une case par lettre. Mots de plus de 4 lettres : une lettre est donnée à la moitié du temps, une autre aux trois quarts.
- Les autres écrivent autant de propositions qu'ils veulent. Accents, majuscules, article en tête et pluriel simple ignorés. Les propositions fausses s'affichent sur la TV ; à une lettre près, le téléphone dit « tout près » à son auteur seulement.
- **Points** : de 1 000 (tout de suite) à 300 (dernière seconde) pour qui trouve. Le dessinateur gagne la moyenne des points de tous les devineurs.
- Le tour finit quand tous ont trouvé, à la fin du temps, ou si le dessinateur se déconnecte. Révélation de 9 s, ou « Suivant » de l'hôte.

## Technique

- `server/modes/dessin.js`, `server/dessin.js` (opérations acceptées), `public/commun/dessin.js` (affichage et planche).
- Les traits passent par l'événement `direct`, sans rediffuser l'état : `{ operations }` du dessinateur, transmis à la TV. `{ demander: true }` renvoie le dessin entier après un rechargement.
- Le mot ne part qu'au dessinateur et à ceux qui ont trouvé, jusqu'à la révélation.
- Contenu : `data/dessin.json` (`id`, `mot`, `niveau` 1 à 3), vérifié par `scripts/verifier-nouveaux-modes.js`.

## Test sur Render

1. Avec 3 téléphones, lancer le jeu : un seul voit les trois mots.
2. Dessiner, remplir une zone avec le pot, gommer, annuler : la TV suit sans retard gênant.
3. Proposer un mot faux, un mot à une lettre près, puis le bon.
4. Recharger la page du dessinateur, puis la TV : le dessin est toujours là.
