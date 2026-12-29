# Mode « Menteur » (tranche 31)

Règles du Perudo, points ouverts tranchés par Claude le 29/12/2026. 2 à 10 joueurs.

## Règles

- Chacun a 3, 4 (par défaut) ou 5 dés, visibles sur son seul téléphone. La TV montre combien de dés chacun possède.
- L'ordre de parole est tiré au sort au début et ne change plus. Le perdant d'un défi ouvre la manche suivante.
- **Enchérir** : « 5 × 4 » veut dire « au moins cinq dés montrent 4 sur toute la table ». Les 1 (pacos, une étoile) sont des jokers.
- **Monter** : une quantité plus grande, ou la même avec une valeur plus haute.
- **Pacos** : passer aux pacos divise la quantité par deux (arrondi au-dessus) ; en revenir la double, plus un. On n'ouvre pas une manche sur les pacos.
- **« Menteur ! »** : tous les dés se dévoilent. L'enchère était tenue : l'accusateur perd un dé. Sinon, c'est l'enchérisseur.
- **Fin** : le premier joueur sans dé arrête la partie.
- **Points** : 300 par défi gagné, puis 200 par dé restant à la fin.
- **Temps** : 20, 30 ou 45 s par tour. Un joueur muet conteste d'office (ou ouvre à « 1 × 2 »). Un joueur déconnecté passe son tour, ses dés restent en jeu.

## Technique

- `server/modes/menteur.js` ; les dés sont dessinés par `public/commun/des.js`.
- Le téléphone ne propose que des enchères permises, le serveur les revérifie. Les dés des autres ne partent qu'à la révélation.

## Test sur Render

1. À 3, vérifier que chacun ne voit que ses dés.
2. Enchérir jusqu'à « Menteur ! », recompter les dés sur la TV.
3. Couper un téléphone à son tour : le tour passe au suivant.
