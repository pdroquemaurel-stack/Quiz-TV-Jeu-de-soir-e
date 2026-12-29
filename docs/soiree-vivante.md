# Tranche 48 : « La soirée vivante »

Mises à jour 24 à 28, demandées par Paul le 28/12/2026 et faites en autonomie : les choix sont ceux de Claude, à revoir après le test.

## Barnabé et les animaux

- Barnabé (`public/tv/barnabe.js`) a six humeurs (neutre, ravi, blasé, surpris, sournois, endormi), cligne des yeux et salue de l'aile. Environ 275 répliques, dans `data/animateur.json` (`moments`).
- **Il commente la partie en cours** : nouveau premier, remontée de deux places ou plus, série de trois bonnes ou mauvaises manches, zéro général, carton plein, tête serrée, échappée. `server/commentaires.js` compare les scores d'avant et d'après, sans lire `etatMode` ; la TV choisit la phrase. La bulle descend du haut 5 s, jamais deux fois de suite pour le même constat. Seulement si Barnabé est « bavard ».
- Une phrase peut contenir `{pseudo}`, `{animal}`, `{places}`, `{serie}` ou `{accessoire}`, sans article devant `{animal}` (« Un Pieuvre »).
- Un joueur déconnecté a un animal qui dort.
- **Accessoires** gagnés à la fin d'une partie (`server/accessoires.js`). Le plus rare des nouveaux est porté tout de suite, sauf si le joueur en a déjà choisi un. On en change sur le téléphone, en salle d'attente et au plateau (`joueur:accessoire`). Ils restent après une nouvelle aventure.

| Accessoire | Il faut |
|---|---|
| Nœud papillon | Une partie jouée |
| Casquette, fleur, couronne | Une médaille de bronze, d'argent, d'or |
| Bandeau | Remonter de deux places au classement global |
| Bonnet à pompon | Trois parties sans médaille |
| Lunettes de soleil | Trois médailles |
| Moustache | Cinq parties jouées |
| Haut-de-forme | Trois médailles d'or |

## Moments forts (`public/tv/mise-en-scene.js`)

- « Dernière manche » traverse l'écran dans les jeux qui comptent leurs manches (trois ou plus).
- Au classement d'une manche, chaque ligne part de son ancienne place et glisse à la nouvelle.
- Podium : les animaux montent sur les marches, roulement de tambour, confettis.
- Cérémonie : les titres d'abord, du dernier au premier, puis le vainqueur en grand. À 5 joueurs ou moins, une seule colonne de grandes cartes, avec la raison du titre.
- Explication : chrono à côté du titre, cartes plus rapides, Barnabé dessous (à 5 joueurs ou moins).

## Ambiance réglée par l'hôte (`hote:ambiance`, `server/ambiance.js`)

En salle d'attente, au plateau et dans le menu pause : Barnabé (bavard, discret, muet), sa voix, la musique et les sons (coupé, doux, normal, fort). Voir `docs/sons.md` pour les musiques.

**Voix** : synthèse vocale du navigateur de la TV. Coupée par défaut : rien ne garantit que le navigateur du stick ait une voix française. Sans voix, Barnabé babille comme avant.

## Téléphone

- Accueil : avec le QR code, il ne reste que le pseudo à taper.
- Choix du jeu en vignettes (image, durée, nombre de joueurs), filtrées par humeur (`server/fiches.js`).
- **Réactions** : six émojis quand il n'y a rien à faire d'autre (`joueur:reaction`, deux par seconde au plus) ; l'animal s'envole avec sur la TV (`tv:reaction`).
- Les points gagnés jaillissent à l'écran, quel que soit le jeu.

## Test de Paul (sur Render)

1. Scanner le QR code : seul le pseudo est demandé.
2. Une partie de quiz à 3 ou plus : Barnabé commente, les lignes du classement glissent, « Dernière manche » passe.
3. Pendant une révélation, envoyer des réactions depuis plusieurs téléphones. La TV reste-t-elle fluide sur le stick ?
4. Pause, « Barnabé et volume » : couper la musique, la remettre, puis essayer la voix.
5. Au plateau, changer d'accessoire. Finir la soirée : les titres, puis le vainqueur.
