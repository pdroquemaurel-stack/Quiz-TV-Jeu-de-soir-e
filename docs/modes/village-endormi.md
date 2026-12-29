# Mode « Le village endormi » (tranche 57)

Jeu de rôles cachés : des loups parmi les villageois, des nuits et des jours. Noms, textes, illustrations et déroulé de la nuit propres à ce jeu. Règles tranchées par Claude le 29/12/2026 (travail en autonomie). **5 à 10 joueurs.**

## Les cartes

| Carte | Camp | Pouvoir |
|---|---|---|
| Villageois | Village | Aucun. |
| Loup | Loups | La nuit, la meute choisit une proie. À égalité, le hasard tranche. |
| Voyante | Village | Chaque nuit, apprend si quelqu'un est un loup (pas son rôle exact). |
| Sorcière | Village | Une fiole de vie et une de poison, une fois chacune, une seule par nuit. |
| Chasseur | Village | Éliminé, il emporte quelqu'un. |
| Garde de nuit | Village | Protège quelqu'un des loups, lui compris. Jamais le même deux nuits de suite. |
| Bouffon | Seul | Gagne s'il est éliminé par le vote. La partie continue. |

## Composition

L'hôte règle le nombre de chaque carte (Options). Une carte au plus par rôle à pouvoir, quatre loups au plus.

- Chaque appui part au serveur. **Injouable, elle est refusée**, avec la raison et une proposition : total différent du nombre de joueurs, aucun loup, ou trop de loups (la partie finirait dès la première nuit).
- Tant qu'elle est refusée, la dernière bonne composition reste.
- Le nombre de joueurs change ensuite ? Au lancement, le serveur prend sa proposition et la TV le dit.

| Joueurs | Loups | Voyante | Chasseur | Sorcière | Garde | Bouffon | Villageois |
|---|---|---|---|---|---|---|---|
| 5 | 1 | 1 | 1 | | | | 2 |
| 6 | 2 | 1 | 1 | 1 | | | 1 |
| 7 | 2 | 1 | 1 | 1 | | | 2 |
| 8 | 2 | 1 | 1 | 1 | 1 | | 2 |
| 9 | 2 | 1 | 1 | 1 | 1 | 1 | 2 |
| 10 | 3 | 1 | 1 | 1 | 1 | 1 | 2 |

La composition est publique : la TV l'affiche. Les rôles des joueurs en vie, jamais.

## Déroulé

1. **Distribution** (40 s au plus) : les cartes volent face cachée vers chaque joueur sur la TV. Sur le téléphone, la carte se retourne **tant que le doigt appuie**.
2. **Nuit, premier moment** (30 s) : tout le monde touche un nom. Les loups leur proie, la voyante qui elle observe, le garde qui il protège, **les autres qui ils soupçonnent**.
3. **Nuit, deuxième moment** (25 s) : tout le monde touche encore un nom. La sorcière agit, la voyante lit sa réponse, les autres donnent un deuxième soupçon, les loups font semblant.
4. **Aube** : la TV retourne la carte des éliminés.
5. **Débat** à voix haute (60, **90** ou 150 s). Tous « prêts à voter » : on passe au vote. L'hôte peut aussi le lancer.
6. **Vote** (35 s) : un nom ou « Personne ». Égalité, ou « Personne » en tête : personne n'est éliminé, sans second tour. Qui a voté pour qui est ensuite montré.
7. Nuit suivante, jusqu'à la victoire d'un camp : plus un loup, ou autant de loups que d'autres.

On peut changer d'avis jusqu'à la fin de l'étape. Quand tout le monde a touché, il reste 3 s.

## La nuit ne trahit personne

- Même écran, mêmes cases, même nombre de lignes, même durée pour tous les joueurs en vie. Tout le monde touche deux fois.
- Les deux moments ont lieu **même si la sorcière est morte**.
- Aucune vibration, aucun son, aucune case grisée. Un choix interdit n'est pas marqué d'avance.
- La TV ne montre pas qui a déjà touché.
- Un test compare les vues de tous les rôles.

## Les éliminés

Ils suivent la partie sans pouvoir agir. Leur téléphone montre qui est qui **tant qu'ils appuient** : ils ne peuvent plus rien changer, sauf en parlant. Un joueur arrivé en cours de partie regarde, sans rien savoir. Le QR code est caché pendant ce jeu, il couvrirait le dixième joueur.

## Points

- Village gagnant : 1 000 par joueur du camp, éliminé ou non. Loups gagnants : 1 500. Bouffon éliminé par le vote : 1 500.
- Encore en vie avec le camp gagnant : + 200.
- Camp du village : + 50 par soupçon juste, 300 au plus, même en cas de défaite. Cela départage les ex æquo.

## Absents et exclus

- Déconnecté : il reste en jeu mais n'est plus attendu. Revenu, il retrouve sa carte et peut agir.
- Exclu : il est éliminé, sa carte est montrée, les choix qui le visaient sont effacés, et la victoire est vérifiée. Un chasseur exclu ou déconnecté ne tire pas.
- Sous 5 joueurs après une exclusion, la partie s'arrête, comme pour les autres jeux.

## Barnabé

Il raconte chaque moment. Bavard **ou discret**, puisqu'il mène le jeu ; muet, seuls les titres restent. Phrases : `village…` dans `data/animateur.json`.

## Aventure

Durée courte, moyenne ou longue : débats de 60, 90 ou 150 s. Barème par rang habituel. La composition est celle de l'hôte si elle va, sinon celle du serveur.

## Test sur Render

1. À 5 : Options, mettre deux loups. Le serveur refuse et propose autre chose.
2. Lancer : les cartes volent, chacun regarde la sienne en appuyant.
3. La nuit, comparer deux téléphones de loin : impossible de savoir qui fait quoi.
4. Couper le Wi-Fi d'un joueur pendant la nuit, le remettre : il retrouve son écran.
5. Finir une partie, vérifier la carte de chacun à la fin.
