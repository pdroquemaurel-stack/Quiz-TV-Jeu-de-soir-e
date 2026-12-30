# Tranche 26 — GéoQuiz

> **Retours du 28/12/2026** : le barème en vigueur est celui de « Barèmes » dans `docs/spec.md`, et les points globaux vont à tous selon le rang dans le jeu.

> **Nouvelles photos (30/12/2026)** : le premier pack comptait 368 villes sur 500 lieux et 152 photos trop petites pour la TV. La sélection est refaite, et la TV fait défiler jusqu'à 4 photos par lieu, réglées dans la page d'aperçu (voir « Contenu » et « Écrans »). Là où cette mini-spec parle de « la photo » d'un lieu, lire « les photos ».

Mini-spec de la tranche 26. Elle a été validée le 28/09/2026 (voir « Choix validés » à la fin). Elle complète `docs/spec.md` et s'appuie sur le socle multi-modes (`docs/modes/estimation.md`) et sur `docs/sons.md`.

> **Tranche 27** : le nombre de manches (3, 5 ou 10) et le temps pour poser son pin (30, 60 ou 90 s) sont des options de l'hôte, choisies dans l'onglet « Options » de la salle d'attente (voir « Options de l'hôte » dans `docs/spec.md`). Les valeurs données ici sont celles par défaut.


Inspiré de GeoGuessr : la TV montre la photo d'un lieu réel, chacun pose un pin sur une carte du monde sur son téléphone, le plus proche marque le plus.

La tranche se code en quatre temps, chacun testé (et commité avec ton accord) avant de passer au suivant :

1. **Contenu** : `scripts/construire-geoquiz.py`, la page d'aperçu, `data/geoquiz.json`, `data/geoquiz-exclus.json`, `scripts/verifier-geoquiz.js` et leurs tests.
2. **Serveur** : `server/modes/geoquiz.js` et ses tests. Le mode n'entre pas encore dans le registre : invisible en jeu.
3. **Téléphone** : le mode entre dans le registre (il apparaît dans le sélecteur de l'hôte), carte, pin, validation, résultat, réglage du nombre de manches.
4. **TV, sons et doc** : photo et chrono, carte des résultats, classement de la manche, crédits, sons, mise à jour de `spec.md`, `sons.md` et `CLAUDE.md`.

Entre les temps 3 et 4, la TV n'a pas encore d'écran GéoQuiz : on ne lance une partie qu'avec des onglets `?dev`, jamais en soirée.


## Règles

- **2 à 10 joueurs.**
- Une partie compte **3, 5 ou 10 manches**, au choix de l'hôte en salle d'attente (**5** par défaut).
- **Manche** : la TV affiche la photo d'un lieu réel en plein écran, le numéro de manche et un chrono de **60 s**. Chaque téléphone affiche une carte du monde.
- **Pin** : un tap sur la carte pose le pin, un nouveau tap le déplace. Glisser pour se déplacer, pincer pour zoomer.
- **Valider** : bouton en bas, grisé tant qu'aucun pin n'est posé. Une fois validé, le pin ne bouge plus et le téléphone affiche « En attente des autres joueurs… (x/n) ».
- **Fin du chrono** : le dernier pin posé est validé automatiquement par le serveur. Sans pin : 0 point.
- **Fin de manche** : quand tous les joueurs attendus encore connectés ont validé, ou à 0 s.
- **Joueurs attendus** : ceux connectés au début de la manche, comme dans les autres modes.
- **Révélation** : 20 s, puis manche suivante. L'hôte peut passer plus tôt (« Suivant »). Après la dernière : podium commun, médailles et points globaux comme les autres modes.

### Points

La distance est calculée **par le serveur** (formule de Haversine, rayon terrestre 6 371 km), entre le pin et le vrai lieu.

`points = arrondi(5000 × e^(−km / 2000))`

| Distance | Points |
|---|---|
| 0 km | 5 000 |
| 100 km | 4 756 |
| 500 km | 3 894 |
| 1 000 km | 3 033 |
| 2 000 km | 1 839 |
| 5 000 km | 410 |
| 10 000 km | 34 |
| 20 000 km | 0 |

- Aucun pin : 0 point.
- Le barème est plus haut que celui des autres modes (5 000 contre 1 000) : sans effet, les médailles se jouent au rang dans la partie.
- Classement avec ex æquo comme partout (1, 1, 3).

### Difficulté des lieux

Chaque lieu a une difficulté (1 facile, 2 moyen, 3 difficile), tirée de sa notoriété (voir « Contenu »). **Une partie mélange les trois**, dans l'ordre croissant (on commence par un lieu facile) :

| Manches | Faciles | Moyens | Difficiles |
|---|---|---|---|
| 3 | 1 | 1 | 1 |
| 5 | 2 | 2 | 1 |
| 10 | 4 | 4 | 2 |

Dans chaque difficulté : d'abord les lieux jamais vus, puis les plus anciennement vus (`tirerQuestions` de `commun.js`). S'il manque des lieux d'une difficulté, on complète avec la difficulté voisine. Jamais deux fois le même lieu dans une partie.


## Phases et chronos

`etatMode.phase` vaut `devinette` ou `revelation`.

| Phase | Durée | Fin |
|---|---|---|
| `devinette` | 60 s | Tous les attendus ont validé, ou fin du chrono (les pins posés sont alors validés) |
| `revelation` | 20 s | Fin du chrono ou « Suivant » de l'hôte. Après la dernière manche : podium |

Une manche dure donc environ 1 min 20, une partie de 5 manches moins de 7 minutes.


## `etatMode` sur le serveur

```json
{
  "phase": "devinette",
  "questions": ["...5 lieux tirés..."],
  "indexQuestion": 1,
  "debutPhaseA": 1758641190000,
  "attendus": ["j_8f3k2a", "j_1b9c7d"],
  "pins": { "j_1b9c7d": { "lat": 48.2, "lng": 2.1 } },
  "reponses": { "j_8f3k2a": { "lat": 41.9, "lng": 12.5, "recuA": 1758641201000 } }
}
```

- `questions`, `indexQuestion`, `debutPhaseA`, `attendus`, `reponses` : les noms des autres modes, pour réutiliser les aides de `commun.js` (`questionCourante`, `tousOntRepondu`, `questionSuivanteOuPodium`, `echeanceDePhase`…). Une « question » est ici un lieu du catalogue.
- `pins` : le dernier pin **non validé** de chaque joueur (brouillon). À la fin du chrono, chaque brouillon d'un attendu sans réponse devient sa réponse.
- `reponses` : les pins **validés**. Seuls eux comptent.
- Distances et points ne sont pas stockés : `calculerResultats(reponses, lieu)` les calcule (fonction pure), comme l'Estimation.


## Événements

Aucun nouvel événement.

| Événement | Contenu en GéoQuiz |
|---|---|
| `joueur:repondre` | En `devinette` : `{ lat, lng, valide }`. `valide: false` à chaque tap (brouillon), `valide: true` avec « Valider ». Refusé si `lat` n'est pas un nombre entre −90 et 90, si `lng` n'est pas un nombre fini, si le joueur n'est pas attendu ou a déjà validé. `lng` est ramenée entre −180 et 180 (la carte peut « faire le tour » du monde). Ignoré en `revelation`. |
| `hote:suivant` | Pendant la révélation : manche suivante (ou podium) |
| `hote:reglerMode` | En salle d'attente : `{ longueur: 3 | 5 | 10, temps: 30 | 60 | 90 }` (tranche 27 ; avant : `{ manches }`) |
| `hote:terminer`, `hote:rejouer` | Comme au quiz |

Pourquoi un brouillon envoyé à chaque tap : le pin doit être validé à la fin du chrono, et **le temps est mesuré par le serveur**, jamais par le téléphone. Le serveur doit donc déjà connaître le dernier pin. Un brouillon ne fait pas de diffusion (`diffuser`) : personne d'autre n'a besoin de le savoir.


## Le secret

| Information | Qui la reçoit, et quand |
|---|---|
| Coordonnées, nom et pays du lieu | **Personne avant la révélation**, ni la TV ni les téléphones. |
| Photos (URL) et crédits | La TV seulement ; elle n'affiche les crédits qu'à la révélation. Les téléphones ne chargent aucune photo (rien à télécharger en 4G). |
| Pin d'un joueur (brouillon ou validé) | Personne avant la révélation, sauf le joueur lui-même. La TV sait seulement qui a validé. |
| Distances, points | À la révélation. |

Les vues sont construites champ par champ, jamais en recopiant le lieu. Des tests le vérifient.


## Ce que reçoit la TV (`etatMode` de `salle:etat`)

| Phase | Contenu |
|---|---|
| `devinette` | `phase`, `numero`, `total`, `photos: [{ image, auteur, licence }]`, `ontRepondu` (liste d'`id`), `tempsRestantMs` |
| `revelation` | Idem, plus `lieu: { nom, pays, lat, lng }`, `resultats: [{ id, lat, lng, km, points }]` triés par distance, `sansReponse` (attendus sans pin), `photoSuivante` (pour le préchargement, absente après la dernière), puis `classement` |
| podium | `classement` |


## Ce que reçoit un téléphone (`joueur:etat`)

| Écran | Contenu |
|---|---|
| `devinette` | `numero`, `total`, `pin` (son brouillon, ou `null`) : le pin revient après un rechargement de la page |
| `pin_valide` | `pin`, `nbValides`, `nbAttendus` : « En attente des autres joueurs… (x/n) » |
| `resultat` | `lieu: { nom, pays, lat, lng }`, `pin` (ou `null`), `km` (ou `null`), `points`, `score`, `rang` ; « Suivant » pour l'hôte |
| `attente_question` | Joueur arrivé en cours de manche |


## Écrans

### Téléphone (portrait)

- **Devinette** : en haut « Manche 2/5 · Regarde la TV », la carte occupe tout le reste, bouton « Valider » en bas (grisé sans pin). Pin à la couleur du joueur.
- **Pin validé** : la carte reste visible avec le pin, **verrouillée** (plus de tap, de glisser ni de zoom), bandeau « En attente des autres joueurs… (x/n) ».
- **Résultat** : la carte montre le vrai lieu (marqueur **vert**), le pin du joueur et une **ligne pointillée** entre les deux, cadrée sur les deux. Dessous : nom du lieu et pays, distance (« 342 km », « moins de 1 km »), points gagnés, score total et rang. Sans pin : le vrai lieu seul et « Pas de pin, 0 point ».

### TV (1920×1080)

- **Devinette** : diaporama des photos du lieu en plein écran, 6 s chacune, en boucle et en fondu, **sans crédit** : un nom d'auteur donnerait un indice (demande de Paul du 30/12/2026). La suivante se charge pendant que l'actuelle est affichée ; une photo introuvable est sautée. Image en `object-fit: cover` sur un fond sombre, `contain` si elle est plus haute que large, en haut « Manche 2/5 » et le chrono avec sa barre, en bas les pastilles des joueurs qui ont validé (`afficherAttenteReponses` de `tv.js`).
- **Révélation** :
  1. carte plein écran : le vrai lieu (marqueur vert, grand), le pin de chaque joueur (disque à sa couleur avec ses initiales), une ligne pointillée de chaque pin vers le vrai lieu, cadrage sur l'ensemble (zoom 6 au plus) ; en haut, le nom du lieu et le pays ;
  2. après 5 s, le classement de la manche arrive à droite par-dessus la carte : rang, joueur, distance, points de la manche, puis le classement général (flèches ▲▼ communes) ;
  3. en bas, le crédit de toutes les photos du diaporama, toujours visible (les licences l'exigent).
- **Crédit** (révélation seulement) : « Photos : <auteur> (<licence>), …, Wikimedia Commons », à 40 px (règle de lisibilité de la TV), sur quatre lignes au plus, coupé par « … » au-delà.

### La carte (Leaflet)

- **Leaflet 1.9.4** depuis cdnjs (`https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/`), chargé par les deux `index.html`. Aucune dépendance npm.
- Tuiles **CARTO `light_nolabels`** (sans noms de villes ni de pays), attribution « © OpenStreetMap contributors © CARTO ».
- **Clé CARTO** : depuis 2026, les tuiles CARTO demandent une clé (gratuite, sans compte, sur carto.com/basemaps/apikey ; 5 millions de tuiles par mois en usage non commercial). Sans elle, les tuiles portent « API KEY REQUIRED ». Le dépôt étant public, la clé est une **variable d'environnement `CLE_CARTO`** (sur Render et en local), lue par `server/modes/geoquiz.js` et transmise aux écrans dans les vues (`cleCarte`). Choix de Paul le 28/09/2026.
- Zoom de départ : le monde entier. Zoom max **10**. Bouton de zoom masqué (pincement sur le téléphone ; la TV ne se manipule pas).
- La carte du monde se répète horizontalement ; le serveur ramène la longitude entre −180 et 180, et les lignes pointillées prennent le plus court chemin affiché.
- Si Leaflet ne se charge pas (CDN inaccessible) : seul GéoQuiz est touché, les autres modes n'utilisent pas Leaflet. Le téléphone affiche « Carte indisponible ».


## Sons

Communs à la TV, comme les autres modes (`docs/sons.md`, « Quand jouer quoi ») :

| Moment | Son |
|---|---|
| Nouvelle manche | `etape` |
| Un joueur valide (`ontRepondu` s'allonge) | `reponse` |
| Révélation | `revelation` |

Tic-tac des 5 dernières secondes et podium : communs.


## Contenu

### Fichiers

- `scripts/construire-geoquiz.py` (Python + `requests`), **jamais exécuté par le serveur** :
  1. interroge le SPARQL de Wikidata, une requête par type et par difficulté : lieux avec coordonnées, image, pays et un nom en français, parmi les sites du patrimoine mondial, monuments, attractions, sites archéologiques, ponts, lieux de culte, châteaux et palais, tours et gratte-ciel, montagnes, volcans et chutes d'eau. Une liste écrite à la main, `INCONTOURNABLES` (tour Eiffel, Big Ben, Machu Picchu…), passe avant tous les autres ;
  2. attribue la difficulté selon le nombre de versions de Wikipédia qui ont un article : plus de 50 → 1 (facile), 25 à 50 → 2 (moyen), 10 à 24 → 3 (difficile) ;
  3. lit les fiches Wikidata et écarte, sauf pour les incontournables : les lieux habités (ville, village, île), les lieux démolis (mais pas les ruines), et les zones trop vastes (parcs nationaux, réserves, lacs, deltas, forêts), dont les photos montrent des animaux ou un paysage quelconque. Les lieux de mémoire tragiques (Auschwitz…) sont toujours écartés ;
  4. cherche les photos de chaque lieu : celles qui portent un label de Commons (« image remarquable », « image de qualité »), l'image de Wikidata, celles des articles Wikipédia français et anglais, puis, s'il y en a moins de 4, d'autres photos de Commons qui montrent ce lieu ;
  5. écarte les photos sans auteur ou sans licence libre (CC BY, CC BY-SA, CC0, domaine public), les PNG et SVG, celles de **moins de 1 920 px** de large (la largeur de la TV), les panoramas très allongés et, d'après leur nom et leurs catégories, les vues satellite ou aériennes, les montages, les images anciennes, les dessins, les objets de musée et les portraits ;
  6. note les autres et en garde 4 : l'image principale de Wikidata ou de Wikipédia vaut plus qu'un label, qui garantit une belle photo mais pas un lieu reconnaissable (constaté le 30/12/2026 : un ferry pour la statue de la Liberté) ; un intérieur, un détail ou une photo en hauteur passe après ;
  7. remplit un quota par difficulté (250, 150, 100), les plus connus d'abord, avec au plus 6, 4 et 2 lieux par pays et un quart de montagnes, volcans et cascades ;
  8. écrit `data/geoquiz.json` et la page d'aperçu. Les réponses de Wikimedia sont gardées un jour dans le dossier temporaire : relancer le script après un réglage est rapide.
- `data/geoquiz.json` : `[{ id, nom, pays, lat, lng, difficulte, photos: [{ image, auteur, licence }] }]`, les photos dans l'ordre du diaporama. Id : `l` + numéro Wikidata (`l243` pour la tour Eiffel, Q243), sans collision avec les autres banques dans `questionsVues`.
- `scripts/apercu-geoquiz.html` : jusqu'à 4 photos par lieu, celles du diaporama encadrées en vert et numérotées. Un clic retire une photo, un autre la remet à la fin (il en reste toujours une) ; une case exclut le lieu. Les choix en cours restent dans le navigateur ; « Enregistrer dans le projet » (Chrome ou Edge) écrit `geoquiz.json`, `geoquiz-photos.json` et `geoquiz-exclus.json`. Page générée, non commitée ; son modèle est `scripts/apercu-geoquiz-modele.html`.
- `data/geoquiz-photos.json` : diaporamas réglés à la main, `{ "l243": ["<fichier de Commons>", …] }`, dans l'ordre. Un lieu absent garde toutes ses photos. Lu par le script seulement.
- `data/geoquiz-exclus.json` : liste d'ids exclus à la main (`["l243", …]`), **lue par le serveur** au démarrage. Un lieu exclu n'est jamais tiré.
- `scripts/verifier-geoquiz.js` : vérifie le pack et les exclus.

### Relance du script

Le script réécrit `data/geoquiz.json` en entier, avec les diaporamas réglés à la main, tant que le script propose encore ces photos. Les exclus restent exclus. Il s'arrête sur une erreur réseau claire plutôt que d'écrire un pack incomplet.


## Cas limites

| Situation | Comportement |
|---|---|
| Joueur déconnecté pendant la devinette | Ne bloque pas la manche : on vérifie à nouveau la fin anticipée. Son brouillon est validé à la fin du chrono. |
| Joueur qui revient pendant la même manche | Retrouve sa carte et son pin (brouillon ou validé). |
| Arrivée en cours de partie | 0 point, joue à partir de la manche suivante. |
| Pin validé puis nouveau tap | Refusé par le téléphone (carte verrouillée) et par le serveur. |
| Pin hors du monde (tap sur une copie de la carte) | Longitude ramenée entre −180 et 180. |
| Coordonnées invalides (texte, `NaN`, latitude 95) | Ignorées par le serveur, sans message. |
| Aucun joueur n'a posé de pin | Révélation normale : le vrai lieu seul, personne ne marque. |
| Photo introuvable ou lente sur la TV | « Photo indisponible » ; la manche continue, l'hôte peut attendre la fin ou tout le monde valider. |
| L'hôte termine pendant une devinette | Podium avec les scores actuels, la manche en cours n'est pas comptée. |
| Plus assez de lieux inédits | On réautorise les plus anciens, comme au quiz. |
| Tuiles de la carte lentes | La carte s'affiche quand même (fond gris), les pins restent placés. |


## Modifications à reporter (code partagé)

Uniquement des ajouts :

- `server/modes/index.js` : `geoquiz` entre dans le registre (temps 3).
- `public/joueur/index.html` : écrans GéoQuiz, `<link>` et `<script>` de Leaflet, `<script src="/joueur/modes/geoquiz.js">` (temps 3).
- `public/joueur/joueur.css` : styles des écrans GéoQuiz (temps 3).
- `public/tv/index.html` : écrans GéoQuiz, Leaflet, `tv/modes/geoquiz.js` et `tv/modes/geoquiz.css` (temps 4).
- `.gitignore` : `scripts/apercu-geoquiz.html` (temps 1).
- `docs/spec.md` : ligne « GéoQuiz » dans « Modes de jeu supplémentaires », tranche 26 ; « Contraintes techniques » : une photo à la fois chargée depuis Wikimedia, et Leaflet depuis cdnjs (temps 4).
- `docs/sons.md`, `CLAUDE.md` (structure, commandes) (temps 4).


## Tests automatiques

Avec `node:test` et, pour les chronos, `mock.timers`.

**Contenu (temps 1)** : `verifier-geoquiz.js` détecte un id en double ou sans `l` + chiffres, un champ manquant ou en trop, un nom ou un pays vide, une latitude ou une longitude hors bornes, une image qui n'est pas en `https://upload.wikimedia.org/` ou `https://thumb.wikimedia.org/` (d'où Commons sert ses miniatures), un auteur ou une licence vide, une difficulté hors 1–3, un id exclu absent du pack, moins de 10 lieux par difficulté une fois les exclus retirés ; le vrai pack passe.

**Serveur (temps 2)** :

- Haversine : Paris → New York ≈ 5 837 km (à 1 km près), même point → 0, points antipodaux ≈ 20 015 km ; longitude ramenée (190 → −170) ;
- barème : les valeurs du tableau « Points » ;
- tirage : répartition par difficulté (3, 5, 10 manches), ordre croissant, aucun exclu, aucun doublon, complément par la difficulté voisine, pas de répétition sur 3 parties ;
- réglages : 3, 5, 10 acceptés, le reste refusé, 5 par défaut ;
- `joueur:repondre` : validations (pas un objet, `lat` 95, `NaN`, texte, joueur non attendu, déjà validé, hors phase) ; un brouillon remplace le précédent ;
- fin de manche : anticipée quand tous ont validé, après la déconnexion du dernier attendu ; à 60 s les brouillons sont validés, sans brouillon 0 point ; révélation 20 s ; podium après la dernière manche ;
- secret : en `devinette`, ni `vueTv` ni `vueJoueur` ne contiennent `lat`/`lng`/`nom`/`pays` du lieu ; `vueJoueur` ne contient jamais `image` ni le pin d'un autre joueur ;
- points ajoutés à la révélation seulement, pas comptés si l'hôte termine pendant la devinette ; « Suivant » de l'hôte seulement ;
- `npm test` : tous les tests des autres modes restent verts, sans modification.


## Test de la tranche (à faire toi-même)

**Temps 1 (contenu)**

1. `pip install requests` si besoin, puis `py scripts/construire-geoquiz.py` : le script affiche l'avancement (types, lieux, pays, images) puis « 500 lieux écrits ».
2. Ouvrir `scripts/apercu-geoquiz.html` dans Chrome ou Edge : jusqu'à 4 photos par lieu, celles du diaporama encadrées en vert. Cliquer celles à retirer, exclure les lieux inutilisables, puis « Enregistrer dans le projet » et choisir le dossier du projet.
3. `node scripts/verifier-geoquiz.js` : nombre de lieux par difficulté, de pays et d'exclus, sans erreur. `npm test` passe.

**Temps 2 (serveur)** : `npm test` passe (tests GéoQuiz et tous les autres).

**Temps 3 (téléphone)**, en local avec des onglets `?dev` (portrait) :

1. Le sélecteur de l'hôte propose GéoQuiz, jouable à 2. Le réglage « Manches » propose 3, 5, 10.
2. Lancer : la carte du monde entier, sans noms de villes, attribution en bas. Glisser, zoomer à la molette (pincement sur un vrai téléphone, sur Render). Zoom bloqué au niveau 10.
3. « Valider » grisé ; un clic pose le pin, un autre le déplace ; « Valider » s'active. Valider : carte verrouillée, « En attente des autres joueurs… (1/2) ».
4. Recharger l'onglet pendant la manche : le pin revient.
5. Poser un pin sans valider dans le second onglet, attendre 60 s : révélation, ses points sont comptés. Un troisième onglet sans pin : « Pas de pin, 0 point ».
6. Résultat : marqueur vert, ligne pointillée, lieu, pays, distance, points ; « Suivant » chez l'hôte seulement.

**Temps 4 (TV)**, TV dans un onglet en 1920×1080 avec le son, puis sur Render avec de vrais téléphones :

1. Photo plein écran, « Manche 1/5 », chrono et barre, aucun crédit ; « ding » à la manche, « tic » à chaque validation, tic-tac sur les 5 dernières secondes.
2. Secret : dans les outils de développement de la TV (messages Socket.IO), aucune coordonnée ni nom du lieu pendant la devinette.
3. Révélation : carte avec le vrai lieu, pins aux couleurs et initiales des joueurs, lignes pointillées ; après 5 s, le classement de la manche ; nom, pays et crédit lisibles depuis le canapé.
4. Partie complète de 5 manches : difficulté croissante, aucun lieu répété, podium et médailles comme les autres modes ; une partie de chaque autre mode se déroule comme avant.
5. **Sur le vrai stick** : les photos s'affichent vite (préchargement pendant la révélation), la carte des résultats est fluide.


## Choix validés

Tranchés par Paul le 28/09/2026 :

1. **Noms** en français : `scripts/construire-geoquiz.py`, `data/geoquiz.json`, `data/geoquiz-exclus.json`, `scripts/apercu-geoquiz.html`, champs `id, nom, pays, lat, lng, image, auteur, licence, difficulte`.
2. **Joueurs** : 2 à 10.
3. **Manches** : 3, 5 ou 10 au choix de l'hôte, 5 par défaut.
4. **Rythme** : devinette 60 s, révélation 20 s puis manche suivante automatique, l'hôte pouvant passer plus tôt.
5. **Difficulté** : plusieurs difficultés dans une même partie, dans l'ordre croissant.
6. **Crédit** des photos sur la TV à la révélation seulement, pour ne pas donner d'indice (choix de Paul du 30/12/2026 ; il était visible dès la devinette).
7. **Types de lieux** : ceux de la demande, plus châteaux et îles. *(Remplacé le 30/12/2026 : ni villes, ni îles, ni lacs, ni parcs nationaux, voir « Contenu ».)*
