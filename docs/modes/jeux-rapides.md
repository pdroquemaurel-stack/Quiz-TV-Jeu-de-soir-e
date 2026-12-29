# Les cinq jeux rapides (tranche 46)

Prévus sous les noms M7, M1, M2, M4 et M5. Règles tranchées par Claude le 29/12/2026 (travail en autonomie).
Les trois premiers partagent le même déroulé : `server/modes/manches.js`.

## Vrai ou faux éclair (`vrai-faux`, 2 à 10)

- 12, 20 ou 30 affirmations, 6, 8 ou 12 s chacune, puis 5 s de révélation avec une explication.
- 100 points par bonne réponse, ×2 dès la troisième de suite, ×3 dès la cinquième. Une erreur ou un silence casse la série.
- Contenu : `data/vrai-faux.json` (`texte`, `vrai`, `explication`).

## Le sondage (`sondage`, 2 à 10)

- 4, 6 ou 10 questions, 30, 40 ou 60 s. Chacun écrit jusqu'à trois réponses.
- Le fichier classe 5 à 8 réponses, de la plus courante à la moins courante : 500, 400, 300, 250, 200, 150, 100, 100 points. Deux essais sur la même réponse ne comptent qu'une fois.
- Le classement est **écrit à la main, pas issu d'un vrai sondage** : les places se discutent, et se corrigent dans `data/sondage.json` (`texte`, `reponses` avec `variantes`).

## Dans l'ordre (`dans-l-ordre`, 2 à 10)

- 5, 8 ou 12 questions, 20, 30 ou 45 s. Quatre éléments à toucher du premier au dernier.
- 200 points par élément à sa place. Tout juste : un bonus de 400 (immédiat) à 200 (dernière seconde).
- Contenu : `data/dans-l-ordre.json` (`texte`, `elements` déjà rangés, avec la valeur montrée à la fin).

## Deux vérités, un mensonge (`deux-verites`, 3 à 10)

- Chacun écrit trois phrases sur lui-même (150 s, 80 caractères) et marque la fausse. Qui n'écrit rien ne passe pas.
- Les séries passent une à une, phrases mélangées : 20, 30 ou 45 s pour voter.
- 500 points pour avoir trouvé le mensonge, 250 à l'auteur par joueur trompé.

## Le mot interdit (`mot-interdit`, 3 à 10)

- Chacun son tour parle 45, 60 ou 90 s et fait deviner des mots à voix haute, sans dire les trois mots interdits de la carte.
- L'orateur touche le nom de celui qui a trouvé : 200 points chacun. « Passer » ne coûte rien, sinon du temps.
- À quatre et plus, un censeur voit la carte et peut l'annuler (« Mot interdit ! »). À trois, pas de censeur.
- La TV ne montre un mot qu'une fois joué.
- Contenu : `data/mot-interdit.json` (`mot`, trois `interdits`).

Tout le contenu se vérifie avec `node scripts/verifier-nouveaux-modes.js`.

## Test sur Render

1. Une partie courte de chaque jeu, à 3 ou 4 téléphones.
2. Vrai ou faux : 6 s suffisent-elles pour lire ?
3. Le sondage : noter les réponses refusées à tort, à ajouter en variantes.
4. Le mot interdit : le censeur entend-il, et a-t-il le temps de buzzer ?
