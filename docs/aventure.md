# Tranche 43 : « La grande expédition »

Demandée le 28/12/2026, à partir de la proposition `docs/propositions/ux-aventure.html`. Faite d'un seul tenant, en autonomie : les choix sont ceux de Claude, à revoir après le test de Paul.

## Contenu

- **Animaux** : un par couleur de joueur (Renard 1, Cochon 2, Pieuvre 3, Pingouin 4, Grenouille 5, Dragon 6, Ours 7, Panda 8, Lapin 9, Chat 10). L'animal se choisit en salle d'attente (`joueur:animal`), et change la couleur. Il est figé quand l'hôte choisit le format : un joueur arrivé après, ou qui n'a encore rien choisi, garde un seul choix, jusqu'au lancement du premier jeu. Toutes les pastilles des jeux deviennent des têtes d'animaux. En salle d'attente, `joueur:coucou` fait sauter son animal sur la TV.
- **Barnabé, le hibou** : bulles sur la TV (salle d'attente, roue, explication, podium, carte, cérémonie), répliques dans `data/animateur.json`. Réglage de l'hôte (`hote:ambiance`) : bavard, discret (explications seulement) ou muet.
- **Explication et « Prêt ! »** : trois à cinq cartes avant un jeu pas encore joué dans la salle, et après chaque tour de roue, avec les options préréglées du jeu. L'hôte peut les modifier depuis son téléphone : le chrono s'arrête tant que le panneau est ouvert (`hote:retenir`). Le jeu démarre quand tous les connectés sont prêts, après 30 s, ou avec « Passer ».
- **Roue** (`hote:roue`) : tirée par le serveur parmi les jeux jouables, non décochés (`hote:exclureMode`) et pas encore joués dans la soirée ; 6 quartiers au plus. Un seul « Autre jeu » par aventure (`hote:relancerRoue`).
- **Plateau** : après chaque jeu, la TV montre un plateau télé : chaque joueur derrière son pupitre, avec ses points et ceux qu'il vient de gagner. Il remplace le tableau et la carte, sur le fond habituel du jeu. Il s'affiche aussi dès que l'hôte a choisi le format, avant le premier jeu, à la place du QR code géant (le petit reste dans le coin) : aucun jeu n'y est annoncé, la roue et l'explication s'en chargent. Sur le téléphone de l'hôte, en aventure, le choix d'un jeu à la main est replié sous « Choisir le jeu à la main ».
- **Format** : l'hôte choisit « Jeu unique » ou « Aventure ». En aventure, il règle le nombre de jeux (2 à 15) et la durée de chaque jeu (courte, moyenne ou longue), qui fixe les options de tous les jeux (`server/durees.js`). La « soirée en un bouton » a été retirée.
- **Cérémonie finale** : après le dernier jeu d'une aventure, sur l'écran du grand gagnant, un titre différent pour chacun et une affiche à photographier. En jeu unique, « Finir la soirée » (`hote:ceremonie`) au tableau.
- **Téléphone manette** : en haut son animal, son pseudo, son score et la consigne (« À toi de jouer » ou « Regarde la TV ») ; les actions en bas.
- **Admin** : liste « Avant la soirée », formulaires qui produisent le JSON à coller, et lien vers la répétition générale `/tv?demo`.

## Retours du 28/12/2026

- **Points globaux pour tous**, selon le classement du jeu : 15, 12, 10, 8, 6, 5, 4, 3, 2, 1. Ex æquo : mêmes points. Un score de 0 ne rapporte rien.
- **Jeux plus punitifs** : voir « Barèmes » dans `docs/spec.md`.
- **Estimation** se joue à 2.

## Serveur

Nouvel état de salle `annonce` (`salle.annonce` : `etape` `roue` puis `explication`, `finA`, `prets`, `quartiers`). La logique est dans `server/annonce.js` (roue, soirée) et `server/aventure.js` (titres). `hote:lancer` et `hote:rejouer` passent par l'explication seulement s'ils reçoivent `{ annonce: true }`.

## Non repris de la proposition

Les réactions, les accessoires et la voix sont venus avec la tranche 48 (`docs/soiree-vivante.md`). Restent : les vraies voix enregistrées et les titres liés à un jeu précis (« le plus beau bluff »).

## Test de Paul (sur Render)

1. TV : salle d'attente, Barnabé parle. 3 téléphones : chacun change d'animal, touche son animal (il saute sur la TV).
2. Hôte : « Aventure », 3 jeux, durée courte. La roue tourne, l'explication et les options s'affichent ; l'hôte change une option, puis tout le monde appuie « Prêt ! ».
3. Jouer jusqu'au podium : le plateau s'affiche, avec les points gagnés sur chaque pupitre.
4. Enchaîner les jeux jusqu'à la cérémonie : un titre par joueur.
5. `/tv?demo` sur le stick : la roue et le plateau restent fluides.
