# Mode « Plus ou moins » (tranche 54)

Deux boutons, quelques secondes. Règles tranchées par Claude le 29/12/2026 (travail en autonomie). 2 à 10 joueurs.

## Variantes (options de l'hôte)

- **Plus ou moins** : la TV montre une valeur connue, puis un deuxième élément. Est-il plus haut, plus grand, plus récent… ou l'inverse ?
- **Exact ou faux** : une équation s'affiche. Exacte ou fausse ?
- **Les deux** (par défaut) : moitié de chaque, dans un ordre imprévisible.

Autres options : 10, **15** ou 25 questions ; 6, **8** ou 12 s ; niveaux des équations (Facile, Moyen, Difficile, **tous**), du plus facile au plus dur pendant la partie.

## Points

- La courbe du quiz : 1 000 points tout de suite, puis de moins en moins vite vers **10 à la dernière seconde**.
- La première seconde et demie ne coûte rien : c'est le temps de lire.
- **Série** : +10 % par bonne réponse d'affilée à partir de la deuxième, jusqu'à +50 %. Avec deux boutons, toucher au hasard tout de suite serait sinon une bonne tactique ; la série récompense ceux qui réfléchissent.
- Une erreur ou un silence : 0 point, et la série repart de zéro. Jamais de points négatifs.

## Les valeurs réelles : `data/plus-ou-moins.json`

Quatorze séries. Chacune a sa `source`, ses deux boutons (`plus`, `moins`), son `unite`, et l'écart minimum entre deux valeurs comparées (`ecartMin`, ou `ecartPourcent` du plus grand).

- **Que du stable** : altitudes, hauteurs, longueurs, superficies, dates, naissances, températures de fusion, planètes, numéros de département, distances depuis Paris, nombres de cases ou de touches. Pas de population, de prix, de record ni de fortune : ces valeurs changent.
- **Vérifiées** le 29/12/2026 avec Wikidata et les articles Wikipédia, une par une, par un script. Les distances sont calculées depuis les coordonnées des villes.
- **Écartées faute de certitude** : le Nil et l'Amazone (longueur discutée), la tour de Pise (56 ou 58 m), la Suède (avec ou sans ses eaux), le viaduc de Millau et l'Etna (ils changent), le Scrabble et le Minitel (plusieurs dates possibles), la Vilaine (non confirmée).
- **L'écart minimum** absorbe les petites différences entre sources : on ne compare jamais l'Everest et le K2, ni l'or et le cuivre.
- Le deuxième élément est pris parmi les six plus proches du premier : sinon la réponse saute aux yeux. Aucun élément ne revient deux fois dans une partie.

## Les équations : `server/modes/equations.js`

Le serveur les invente, moitié exactes, moitié fausses.

| Niveau | Calculs |
|---|---|
| Facile | Additions et soustractions jusqu'à 40, tables de multiplication |
| Moyen | Nombres à deux chiffres, tables jusqu'à 12, divisions |
| Difficile | Deux chiffres × un chiffre, priorité (`8 + 3 × 7`), pourcentages, carrés, soustractions à trois chiffres |

Une fausse équation se trompe comme on se trompe : retenue oubliée, ligne d'à côté dans la table, calcul de gauche à droite sans la priorité, chiffres voisins inversés, une ou deux unités de trop.

## Technique

- Le déroulé est celui des jeux rapides (`server/modes/manches.js`), qui accepte maintenant les réglages propres à un mode.
- La valeur cachée, le bon résultat et la bonne réponse ne partent qu'à la révélation, vers la TV comme vers les téléphones.
- Aucun rôle clé : un joueur exclu ou déconnecté n'est plus attendu.
- `node scripts/verifier-plus-ou-moins.js` vérifie le fichier.

## Test sur Render

1. Une partie « Les deux » de 10 questions. Répondre vite, puis à la dernière seconde : l'écart de points est énorme.
2. Options : « Exact ou faux », niveau Difficile seul. Les fausses équations sont-elles crédibles ?
3. Trois bonnes réponses de suite : le téléphone annonce « 3 de suite : +20 % ».
