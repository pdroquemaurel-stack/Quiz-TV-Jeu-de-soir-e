# Mode « Le téléphone dessiné » (tranche 45)

Règles tranchées par Claude le 29/12/2026 (travail en autonomie). 3 à 10 joueurs, meilleur à partir de 5.

## Règles

- **Étape 1** (45 s) : chacun écrit une phrase (70 caractères au plus). Trois idées sont proposées, à toucher.
- **Étapes suivantes** : les phrases tournent. Le suivant dessine (45, 60 ou 90 s), celui d'après écrit ce qu'il voit, etc. Personne ne voit deux fois la même chaîne.
- 3, 5 ou 7 étapes au choix de l'hôte, au plus le nombre de joueurs, et toujours un nombre impair : une chaîne finit par une phrase.
- **Rien rendu** : une phrase manquante reprend la dernière connue, un dessin manquant laisse une feuille blanche. Un dessin commencé compte, même sans « J'ai fini ».
- **Le film** : la TV repasse chaque chaîne maillon par maillon ; les dessins se retracent sous les yeux de tous. L'hôte peut avancer avec « Suivant ».
- **Le vote** (20 s) après chaque chaîne : son moment préféré, jamais le sien. 300 points par vote reçu, et 500 à toute la chaîne si la phrase du début est arrivée intacte.

## Technique

- `server/modes/telephone-dessine.js`, avec le moteur de dessin de Dessine et devine.
- Les traits restent sur le serveur (événement `direct`). Le joueur qui devine demande le dessin reçu, la TV demande ceux de la chaîne montrée, jamais avant le film.
- Contenu : `data/telephone-dessine.json` (`id`, `phrase`), vérifié par `scripts/verifier-nouveaux-modes.js`.

## Test sur Render

1. À 3 ou plus, une partie complète : chacun écrit, dessine, devine.
2. Recharger un téléphone en plein dessin : le dessin est toujours là.
3. Regarder le film sur le stick : les dessins se retracent sans à-coups gênants.
