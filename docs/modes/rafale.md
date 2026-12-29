# Mode « La rafale » (tranche 47)

Les mini-jeux éclair. Règles tranchées par Claude le 29/12/2026 (travail en autonomie). 2 à 10 joueurs.

## Règles

- 8, 12 ou 20 défis à la suite, 6, 8 ou 12 s pour répondre à chacun. Tous les types passent avant d'en revoir un.
- Un défi : annonce (3,5 s), observation si besoin, jeu, résultat (5 s).
- Points au rang des temps : 500, 400, 320, 260, 210, 170, 140, 120, 110, 100. Raté ou trop lent : 0. Une seule réponse par défi.

| Défi | Ce qu'il faut faire |
|---|---|
| Réflexe | Toucher dès que l'écran passe au vert. Avant : faux départ. |
| Calcul | Une addition, une soustraction ou une multiplication, quatre choix |
| L'intrus | Un emoji différent parmi vingt-cinq |
| Mémoire | Cinq couleurs montrées par la TV, à refaire dans l'ordre |
| Chrono mental | Toucher après 4 à 8 secondes comptées de tête : le plus proche gagne |
| Dans la foule | Compter un animal montré quelques secondes sur la TV |
| L'encre | Toucher la couleur de l'encre, pas celle du mot écrit |
| De 1 à 9 | Toucher neuf chiffres dans l'ordre |

## Technique

- `server/modes/rafale.js` (déroulé) et `server/modes/defis-eclair.js` (les types : en ajouter un y suffit côté serveur, plus sa zone sur la TV et le téléphone).
- **Le temps est mesuré par le serveur**, à la réception. Un téléphone au réseau lent perd donc quelques centièmes au Réflexe.
- Pendant le Réflexe et le Chrono mental, aucun temps restant n'est envoyé : il donnerait la réponse.

## Test sur Render

1. Une partie de 8 défis, à plusieurs téléphones sur le même Wi-Fi.
2. Réflexe : les écarts paraissent-ils justes d'un téléphone à l'autre ?
3. L'intrus : les paires d'emojis se distinguent-elles sur tous les téléphones ?
