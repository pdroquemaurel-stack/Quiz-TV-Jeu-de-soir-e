# Tranche 43 : « La grande expédition »

Demandée le 28/12/2026, à partir de la proposition `docs/propositions/ux-aventure.html`. Faite d'un seul tenant, en autonomie : les choix sont ceux de Claude, à revoir après le test de Paul.

## Contenu

- **Animaux** : un par couleur de joueur (Renard 1, Cochon 2, Pieuvre 3, Pingouin 4, Grenouille 5, Dragon 6, Ours 7, Panda 8, Lapin 9, Chat 10). L'animal se choisit en salle d'attente (`joueur:animal`), et change la couleur. Toutes les pastilles des jeux deviennent des têtes d'animaux. En salle d'attente, `joueur:coucou` fait sauter son animal sur la TV.
- **Barnabé, le hibou** : bulles sur la TV (salle d'attente, roue, explication, podium, carte, cérémonie), répliques dans `data/animateur.json`. Réglage de l'hôte (`hote:ambiance`) : bavard, discret (explications seulement) ou muet.
- **Explication et « Prêt ! »** : trois cartes avant un jeu pas encore joué dans la salle. Le jeu démarre quand tous les connectés sont prêts, après 20 s, ou avec « Passer » de l'hôte.
- **Roue** (`hote:roue`) : tirée par le serveur parmi les jeux jouables, non décochés (`hote:exclureMode`) et pas encore joués dans la soirée ; 6 quartiers au plus. Un seul « Autre jeu » par aventure (`hote:relancerRoue`).
- **Carte** : en aventure, elle remplace le tableau. Une case par point global, l'arrivée est l'objectif. Elle ne fait qu'afficher les points : aucune case n'a d'effet, pour que tous jouent à égalité (les « cases surprises » ont été retirées à la demande de Paul, le 28/12/2026). La petite partie garde le tableau.
- **Soirée en un bouton** (`hote:soiree`) : Courte (5 cases), Normale (9) ou Longue (15), options de chaque jeu à la valeur courte, moyenne ou longue, puis la roue. « Personnaliser » garde le chemin d'avant.
- **Cérémonie finale** : sur l'écran du grand gagnant, un titre différent pour chacun et une affiche à photographier. Automatique à la fin d'une aventure ; sinon « Finir la soirée » (`hote:ceremonie`) au tableau.
- **Téléphone manette** : en haut son animal, son pseudo, son score et la consigne (« À toi de jouer » ou « Regarde la TV ») ; les actions en bas.
- **Admin** : liste « Avant la soirée », formulaires qui produisent le JSON à coller, et lien vers la répétition générale `/tv?demo`.

## Serveur

Nouvel état de salle `annonce` (`salle.annonce` : `etape` `roue` puis `explication`, `finA`, `prets`, `quartiers`). La logique est dans `server/annonce.js` (roue, soirée) et `server/aventure.js` (titres). `hote:lancer` et `hote:rejouer` passent par l'explication seulement s'ils reçoivent `{ annonce: true }`.

## Non repris de la proposition

Les réactions depuis le téléphone, les vraies voix enregistrées et les titres liés à un jeu précis (« le plus beau bluff »).

## Test de Paul (sur Render)

1. TV : salle d'attente, Barnabé parle. 3 téléphones : chacun change d'animal, touche son animal (il saute sur la TV).
2. Hôte : « Courte ». La roue tourne, l'explication s'affiche, tout le monde appuie « Prêt ! », le jeu démarre.
3. Jouer jusqu'au podium : la carte s'affiche, les animaux avancent d'autant de cases que de points gagnés.
4. Tourner la roue jusqu'à la cérémonie : un titre par joueur.
5. `/tv?demo` sur le stick : la roue et la carte restent fluides.
