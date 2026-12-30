# Quiz TV

Jeu de soirée entre amis : la TV (page web ouverte dans le navigateur du Mi TV Stick) héberge une salle de jeu, les joueurs la rejoignent en scannant un QR code et jouent depuis une page web sur leur téléphone.

**La spec complète du MVP est dans `docs/spec.md`. Lis la section concernée avant de commencer chaque tranche.**

## Stack

- Serveur : Node.js + Express + Socket.IO (ES modules, `"type": "module"`)
- Pages TV et joueur : HTML/CSS/JS vanilla, sans framework, sans build
- TV : la page `/tv`, ouverte dans un navigateur installé sur le Mi TV Stick 4K. L'APK (coquille Kotlin, dossier `android-tv/`) est en réserve (tranche 9)
- Hébergement : Render (offre gratuite)
- Aucune base de données : toutes les salles vivent en mémoire

## Structure

```
admin.html          # espace admin (double-clic) : ajouter du contenu, tester, mettre en ligne, pour un non-initié
server/
  index.js          # Express + Socket.IO, routes /tv, /joueur, /sante
  salles.js         # création, recherche, fermeture des salles, joueurs, hôte
  vues.js           # ce que reçoivent la TV (salle:etat) et chaque téléphone (joueur:etat)
  medailles.js      # médailles de fin de partie, points globaux, grand gagnant
  durees.js         # durée d'un jeu (courte, moyenne, longue) → options de chaque mode en aventure
  aventure.js       # statistiques de la soirée et titres de la cérémonie (docs/aventure.md)
  annonce.js        # roue des jeux, explication et « Prêt ! », soirée en un bouton
  presents.js       # les joueurs de la salle, sans ceux que l'hôte vient d'exclure
  journal.js        # journal des événements et des erreurs (logs Render)
  extraits.js       # extraits Deezer du blind test : route /extrait/:id et son cache
  wikipedia.js      # Wiki course : résumé de la cible, vérification des clics, article au hasard (API de Wikipédia FR)
  accessoires.js    # accessoires des animaux, gagnés à chaque fin de partie
  ambiance.js       # réglages de l'hôte : Barnabé, sa voix, volumes de la musique et des sons
  commentaires.js   # ce que Barnabé remarque pendant une partie (compare les scores, ne lit pas etatMode)
  dessin.js         # dessins au doigt : opérations acceptées et gardées
  fiches.js         # vignette de chaque jeu sur le téléphone de l'hôte (emoji, durée, humeur)
  modes/index.js    # registre des modes : salles.js et index.js ne passent que par lui
  modes/commun.js   # tirage, classement, joueurs attendus, enchaînement des questions, options de l'hôte : partagés entre modes
  modes/quiz.js     # tout ce qui est propre au mode quiz (etatMode)
  modes/estimation.js # mode Estimation (docs/modes/estimation.md)
  modes/qui-de-nous.js # mode Qui de nous ? (docs/modes/qui-de-nous.md)
  modes/undercover.js # mode Undercover (docs/modes/undercover.md)
  modes/meme-reponse.js # mode Même réponse (docs/modes/meme-reponse.md)
  modes/bluff.js    # mode Le bluff (docs/modes/bluff.md)
  modes/legende.js  # mode La légende (docs/modes/legende.md)
  modes/blind-test.js # mode Blind test (docs/modes/blind-test.md)
  modes/geoquiz.js  # mode GéoQuiz (docs/modes/geoquiz.md)
  modes/mot-le-plus-long.js # mode Mot le plus long (docs/modes/mot-le-plus-long.md)
  modes/le-compte-est-bon.js # mode Le compte est bon (docs/modes/le-compte-est-bon.md)
  modes/petit-bac.js # mode Petit bac (docs/modes/petit-bac.md)
  modes/nuancier.js # mode Nuancier (docs/modes/nuancier.md)
  modes/defi-encheres.js # mode Le défi des enchères (docs/modes/defi-encheres.md)
  modes/qui-suis-je.js # mode Qui suis-je ? (docs/modes/qui-suis-je.md)
  modes/wiki-course.js # mode Wiki course (docs/modes/wiki-course.md)
  modes/chapeau.js  # mode Le chapeau (docs/modes/chapeau.md), demandé comme « Time's Up »
  modes/cherche-trouve.js # mode Cherche & trouve (docs/modes/cherche-trouve.md)
  modes/dessin.js   # mode Dessine et devine (docs/modes/dessin.md)
  modes/telephone-dessine.js # mode Le téléphone dessiné (docs/modes/telephone-dessine.md)
  modes/menteur.js  # mode Menteur (docs/modes/menteur.md)
  modes/rafale.js   # mode La rafale (docs/modes/rafale.md), ses défis dans modes/defis-eclair.js
  modes/suite-infernale.js # mode La suite infernale (docs/modes/suite-infernale.md)
  modes/plus-ou-moins.js # mode Plus ou moins (docs/modes/plus-ou-moins.md), ses équations dans modes/equations.js
  modes/rebus.js    # mode Rébus d'emojis (docs/modes/rebus.md)
  modes/village-endormi.js # mode Le village endormi (docs/modes/village-endormi.md), ses compositions de cartes dans modes/village-composition.js
  modes/manches.js  # déroulé commun de vrai-faux.js, sondage.js et dans-l-ordre.js (docs/modes/jeux-rapides.md)
  modes/deux-verites.js, modes/mot-interdit.js # les deux autres jeux rapides (même mini-spec)
public/
  tv/               # page TV (1920x1080), tv/modes/<mode>.js et <mode>.css pour les écrans d'un mode
  joueur/           # page téléphone (portrait), joueur/modes/<mode>.js idem
  tv/aventure.js    # Barnabé, roue, explication, carte et cérémonie (avec tv/aventure.css)
  tv/demo.js        # répétition générale /tv?demo : l'expédition et tous les écrans des jeux, à 10 joueurs ; controlerDebordements() dans la console
  tv/hibou.js       # Barnabé : dessin SVG, expressions, gestes, clignements (animations dans tv/hibou.css) ; planche dans /tv?demo
  tv/barnabe.js     # Barnabé pendant la soirée : humeurs, voix, commentaires (docs/soiree-vivante.md)
  tv/mise-en-scene.js # dernière manche, dépassements au classement, confettis
  joueur/nouveaux-modes.css # styles des modes de décembre 2026
  commun/ecrans.js  # ces modes écrivent leurs écrans dans leur script, sans toucher aux index.html
  commun/cartes-village.js # illustrations des cartes du Village endormi (TV et téléphone)
  commun/dessin.js  # affichage des dessins et planche à dessin du téléphone
  commun/reactions.js # réactions des téléphones
  images-quiz/      # drapeaux et silhouettes de pays du quiz (SVG)
  joueur/demo.js    # répétition générale /joueur?demo : tous les écrans du téléphone ; controlerTelephone()
  commun/demo-etats.json # états de ces répétitions, écrits par scripts/construire-demo.js
  joueur/exclusion.js # l'hôte exclut un joueur : liste et confirmation
  joueur/aventure.js # téléphone manette, choix de l'animal, roue, « Prêt ! » (avec joueur/aventure.css)
  commun/animaux.js # les dix animaux, un par couleur, et leurs trois humeurs
  tv/sons.js        # sons synthétisés par la TV, et lecture des musiques (docs/sons.md)
  tv/musiques/      # six morceaux de Kevin MacLeod (CC BY 4.0, CREDITS.txt), un par ambiance
  tv/extraits.js    # lecture des extraits Deezer, planche /tv?extraits
  tv/planche-nuancier.js # planche /tv?nuancier : les logos du Nuancier, masqués puis à la couleur cible
  nouveautes/       # visite guidée des nouveautés (/nouveautes/), flèches ← → : TV et téléphone côte à côte, sur les répétitions générales ; les visites précédentes : /nouveautes/?chantiers et /nouveautes/?avant
  commun/           # CSS et JS partagés, dont theme.css (couleurs, un monde par famille de jeux), surfaces.css (liste des surfaces claires, où le texte redevient foncé), decor.css et decor.js (projecteurs, monde de chaque mode), logo.svg, commun/nuancier.js (affichage des logos du Nuancier) et commun/cherche-trouve.js (visionneuse OpenSeadragon)
  cherche-trouve/   # scènes SVG de Cherche & trouve, écrites par scripts/construire-cherche-trouve.js
  gifs/             # vidéos MP4 de La légende (<id Imgflip>.mp4, 1 Mo max)
  logos/nuancier/   # logos SVG du Nuancier (Wikimedia Commons), passés dans scripts/prep-nuancier.html
data/questions.json
data/questions-images.json # questions en images du quiz, écrites par scripts/construire-questions-images.js
data/dessin.json, data/telephone-dessine.json, data/vrai-faux.json, data/sondage.json, data/dans-l-ordre.json, data/mot-interdit.json # contenu des modes de décembre 2026
data/plus-ou-moins.json # valeurs réelles de Plus ou moins, en séries, chacune avec sa source
data/rebus.json        # rébus : catégorie, emojis (antérieurs à 2019), réponse et variantes acceptées
data/village-endormi.json # cartes du Village endormi : nom, camp et règle de chaque rôle
data/animateur.json    # répliques de Barnabé par moment, et les trois cartes de règles de chaque mode
data/estimation.json
data/qui-de-nous.json
data/undercover.json
data/meme-reponse.json
data/bluff.json
data/legende.json
data/blind-test.json   # catalogue du blind test : ids Deezer, métadonnées et playlists d'origine, aucun son
data/playlists-blind-test.json # playlists Deezer importées : id → nom et catégorie du blind test
data/geoquiz.json      # lieux du GéoQuiz : coordonnées, photos Wikimedia du diaporama, auteurs, licences
data/geoquiz-exclus.json # ids de lieux exclus à la main (photos inutilisables)
data/geoquiz-photos.json # diaporamas réglés à la main dans la page d'aperçu : id du lieu → fichiers de Commons, dans l'ordre
data/mots.txt          # dictionnaire du Mot le plus long, un mot par ligne (Lexique 3.83, CC BY-SA 4.0)
data/nuancier.json     # logos du Nuancier : fichier, question, couleur cible, id des formes de la zone
data/defi-encheres.json # défis du Défi des enchères : id et sujet
data/qui-suis-je.json  # personnages de Qui suis-je ? : nom, catégorie, niveau, titre Wikipédia, photo et crédit
data/wiki-course.json  # couples départ → cible de la Wiki course (titres d'articles de Wikipédia FR), avec leur niveau
data/chapeau.json      # mots à piocher du chapeau : id et mot
data/cherche-trouve.json # scènes de Cherche & trouve et position des détails (connue du serveur seul), écrit par le script
scripts/robots.js      # robots joueurs : des parties complètes de chaque mode, avec coupures, pauses et messages absurdes
scripts/robots-modes.js # réponses des robots pour les modes de décembre 2026
scripts/construire-demo.js # écrans de la répétition générale, joués par les robots
scripts/construire-questions-images.js # questions en images : drapeaux, silhouettes, photos et tableaux de Commons
scripts/robots-en-ligne.js # faux joueurs dans une vraie salle
scripts/admin-compteurs.js # compteurs de contenu d'admin.html : ce qui est compté pour chaque jeu (script classique)
scripts/verifier-nouveaux-modes.js # contenu des modes de décembre 2026
scripts/verifier-plus-ou-moins.js
scripts/verifier-rebus.js
scripts/verifier-village-endormi.js
scripts/verifier-questions.js
scripts/verifier-estimation.js
scripts/verifier-qui-de-nous.js
scripts/verifier-undercover.js
scripts/verifier-meme-reponse.js
scripts/verifier-bluff.js
scripts/verifier-legende.js
scripts/telecharger-gifs.py  # complète data/legende.json depuis Imgflip (Python + requests)
scripts/verifier-blind-test.js
scripts/importer-deezer.js   # complète data/blind-test.json depuis des playlists Deezer, chacune avec sa catégorie
scripts/categoriser-blind-test.js # rattache les chansons du blind test aux playlists d'où elles viennent
scripts/construire-geoquiz.py  # construit data/geoquiz.json depuis Wikidata, Wikipédia et Commons (Python + requests)
scripts/apercu-geoquiz-modele.html # modèle de la page où régler le diaporama de chaque lieu
scripts/verifier-geoquiz.js
scripts/construire-mots.js   # construit data/mots.txt depuis Lexique 3.83
scripts/verifier-mots.js
scripts/prep-nuancier.html  # outil de préparation des logos du Nuancier (un fichier ou un lot d'adresses Commons), ouvert en double-cliquant, hors du jeu
scripts/prep-nuancier-outils.js # ses fonctions pures, script classique chargé par la page
scripts/verifier-nuancier.js
scripts/verifier-defi-encheres.js
scripts/construire-qui-suis-je.py # ajoute à data/qui-suis-je.json l'image principale de chaque article Wikipédia (Python + requests)
scripts/verifier-qui-suis-je.js
scripts/verifier-wiki-course.js
scripts/verifier-chapeau.js
scripts/construire-cherche-trouve.js # génère les scènes en emojis (graine fixe) et le catalogue
scripts/verifier-cherche-trouve.js
docs/spec.md
docs/aventure.md   # la grande expédition (tranche 43)
docs/modes/        # une mini-spec par mode de jeu
docs/exclure-un-joueur.md # exclusion d'un joueur par l'hôte (tranche 51)
docs/soiree-vivante.md # Barnabé qui commente, accessoires, musiques, réactions (tranche 48)
docs/sons.md       # mini-spec des sons (tranche 16)
```

## Commandes

- `npm install`
- `npm run dev` : lance le serveur en rechargement auto (`node --watch`)
- `npm test` : tests avec `node:test`, fichiers `*.test.js` seulement (sinon `blind-test.js` serait pris pour un fichier de test)
- `node scripts/robots.js [parties] [mode]` : joue des parties complètes avec de faux joueurs (une erreur donne la graine à rejouer) ; `npm test` en joue une par nombre de joueurs
- `node scripts/construire-demo.js` : réécrit les écrans de la répétition générale (à relancer après un nouveau mode ou un changement de ses vues)
- `node scripts/robots-en-ligne.js <CODE> [nombre] [adresse]` : de faux joueurs rejoignent la salle affichée par la TV, pour essayer un jeu seul
- `node scripts/construire-questions-images.js` : réécrit `questions-images.json` et télécharge les images manquantes
- `node scripts/verifier-nouveaux-modes.js` : vérifie le contenu des modes de décembre 2026
- `node scripts/verifier-plus-ou-moins.js` : vérifie le format de `plus-ou-moins.json` et que chaque valeur a assez de voisines à comparer
- `node scripts/verifier-rebus.js` : vérifie `rebus.json` : 30 rébus par catégorie au moins, emojis affichables sur le stick, aucune réponse acceptée par deux rébus
- `node scripts/verifier-village-endormi.js` : vérifie `village-endormi.json` : une carte par rôle connu du serveur, camp et règle
- `node scripts/verifier-questions.js` : vérifie le format de `questions.json` et de `questions-images.json`
- `node scripts/verifier-estimation.js` : vérifie le format de `estimation.json`
- `node scripts/verifier-qui-de-nous.js` : vérifie le format de `qui-de-nous.json`
- `node scripts/verifier-undercover.js` : vérifie le format de `undercover.json`
- `node scripts/verifier-meme-reponse.js` : vérifie le format de `meme-reponse.json`
- `node scripts/verifier-bluff.js` : vérifie le format de `bluff.json`
- `node scripts/verifier-legende.js` : vérifie `legende.json` et les vidéos de `public/gifs/`
- `py scripts/telecharger-gifs.py` (après `pip install requests`) : ajoute des GIF Imgflip au catalogue de La légende
- `node scripts/importer-deezer.js "<id de playlist>[=<catégorie>]" […]` : ajoute les chansons de playlists Deezer publiques au catalogue du blind test et note chaque playlist avec sa catégorie (par défaut son titre)
- `node scripts/categoriser-blind-test.js` : relit les playlists de `data/playlists-blind-test.json` et rattache à chaque chanson du catalogue les playlists où elle se trouve, sans rien changer d'autre ; liste celles à ranger à la main
- `node scripts/verifier-blind-test.js` : vérifie `blind-test.json` ; avec `--deezer`, liste en plus les extraits devenus indisponibles
- `py scripts/construire-geoquiz.py` (après `pip install requests`) : reconstruit le pack de lieux du GéoQuiz et la page d'aperçu `scripts/apercu-geoquiz.html` (non commitée), où retirer des photos du diaporama de chaque lieu dans Chrome ou Edge ; ces réglages et les exclus sont gardés
- `node scripts/verifier-geoquiz.js` : vérifie `geoquiz.json` et `geoquiz-exclus.json`
- `node scripts/construire-mots.js [<Lexique383.tsv>]` : reconstruit `data/mots.txt` depuis Lexique 3.83, téléchargé par le script ou lu dans le fichier donné
- `node scripts/verifier-mots.js` : vérifie `mots.txt`
- `scripts/prep-nuancier.html` (double-clic, Chrome ou Edge) : prépare les logos du Nuancier, depuis un fichier ou une liste d'adresses Commons, et les écrit dans `public/logos/nuancier/` et `data/nuancier.json`
- `node scripts/verifier-nuancier.js` : vérifie `nuancier.json` et les logos de `public/logos/nuancier/`
- `node scripts/verifier-defi-encheres.js` : vérifie le format de `defi-encheres.json`
- `py scripts/construire-qui-suis-je.py` (après `pip install requests`) : ajoute les photos manquantes à `qui-suis-je.json` (image principale de l'article Wikipédia français, sinon anglais, même non libre) et écrit la page d'aperçu `scripts/apercu-qui-suis-je.html` (non commitée)
- `node scripts/verifier-qui-suis-je.js` : vérifie le format de `qui-suis-je.json`
- `node scripts/verifier-wiki-course.js` : vérifie le format de `wiki-course.json` ; avec `--wikipedia`, vérifie en plus en ligne que chaque titre existe, sans redirection ni homonymie, et que chaque départ a au moins 20 liens
- `node scripts/verifier-chapeau.js` : vérifie le format de `chapeau.json`
- `node scripts/construire-cherche-trouve.js` : réécrit les scènes SVG de `public/cherche-trouve/` et `data/cherche-trouve.json` (mêmes scènes à chaque fois, graine fixe)
- `node scripts/verifier-cherche-trouve.js` : vérifie `cherche-trouve.json` et la présence des images

## Ajouter un mode

Après la mini-spec `docs/modes/<mode>.md` validée :

1. `server/modes/<mode>.js` : le contrat du registre (`id`, `nom`, `regleCourte`, `joueursMin`, `demarrerPartie`, `enregistrerReponse`, `verifierFinAnticipee`, `suivant`, `echeance`, `avancer`, `decalerHeures`, `vueTv`, `vueJoueur`, et `exclure` si un joueur a un rôle clé : voir `docs/exclure-un-joueur.md`), avec les aides de `modes/commun.js` (`questionCourante`, `questionSuivanteOuPodium`, `echeanceDePhase`, `tempsRestantMs`, `decalerHeures` pour la pause…), ses options de l'hôte (longueur et temps pour répondre, avec `creerOptions`) et ses tests.
2. `server/modes/index.js` : le mode entre dans le registre, et `public/commun/decor.js` (`MONDES`) lui donne sa couleur (un test le vérifie). `server/fiches.js` : sa vignette sur le téléphone de l'hôte.
3. Une nouvelle carte blanche, sur la TV ou le téléphone, ajoute sa classe à `public/commun/surfaces.css` : son texte y devient foncé. TV : les écrans dans `public/tv/index.html`, `public/tv/modes/<mode>.js` (avec `afficherAttenteReponses` de `tv.js` pour les écrans d'attente) et `public/tv/modes/<mode>.css`, tous deux chargés par `tv/index.html`.
4. Téléphone : les écrans dans `public/joueur/index.html`, `public/joueur/modes/<mode>.js`, et leurs styles dans `joueur.css`.
5. Contenu : `data/<mode>.json` et `scripts/verifier-<mode>.js`, avec leurs tests.
6. Barnabé : les trois cartes de règles du mode dans `data/animateur.json` (`regles`). Le téléphone ne doit avoir aucun écran `avant_jeu`.
7. Sons : la table « Quand jouer quoi » de `docs/sons.md`, et la famille de musique du mode dans `public/tv/sons.js`.
8. Doc : `docs/spec.md` (« Modes de jeu supplémentaires », tranches), ce fichier (structure, commandes) et la fiche du mode dans `admin.html` (liste `JEUX`) et son compteur dans `scripts/admin-compteurs.js` (un test le vérifie).

## Règles d'architecture (non négociables)

- **Serveur autoritaire** : les clients envoient des actions, le serveur diffuse l'état complet. Aucune logique de jeu côté client.
- Le temps est **toujours mesuré par le serveur**, jamais par l'horloge du téléphone.
- Un téléphone ne reçoit **jamais** la bonne réponse avant la révélation. Seule exception : le maître du jeu du Blind test, pour les chansons de sa manche.
- Chaque action `hote:*` vérifie côté serveur que l'émetteur est bien l'hôte.
- L'identité d'un joueur repose sur son `id` mémorisé dans le `localStorage`, pas sur le socket.
- Ce qui est propre au quiz reste dans `etatMode` et `server/modes/quiz.js`, pour pouvoir ajouter d'autres modes sans toucher au reste.
- Le code commun (`server/index.js`, `server/salles.js`, `server/vues.js`) ne lit jamais `etatMode` : c'est la zone privée de chaque mode.
- Noms de champs et d'événements : exactement ceux de la spec (`salle:etat`, `joueur:repondre`, `etatMode`…).

## Déploiement (Render)

- **Jamais de push sur `main` pendant une soirée** : chaque push redéploie Render et redémarre le serveur, toutes les parties en cours sont perdues.
- **`URL_PUBLIQUE` est obligatoire sur Render** (adresse HTTPS du service) : sans elle, le QR code encode l'adresse interne du conteneur, illisible pour les téléphones. Le serveur affiche un avertissement au démarrage si elle manque.
- **`CLE_CARTO`** (clé gratuite CARTO) : sans elle, la carte du GéoQuiz porte « API KEY REQUIRED ». En local : `$env:CLE_CARTO="…"; npm run dev`.
- `/sante` donne le nombre de salles, de joueurs connectés et l'heure de démarrage (`demarreA`) : si elle change, le serveur a redémarré.

## Style de code

- Simple et lisible avant tout, jamais optimisé au détriment de la clarté.
- Pas de TypeScript, pas de framework front, pas d'étape de build.
- Dépendances au strict minimum : **demande-moi avant d'en ajouter une**.
- Noms de variables et de fonctions en français, cohérents avec la spec.
- Commentaires en français, uniquement quand le code ne suffit pas.
- Fonctions courtes. Pas d'abstraction « pour plus tard ».

## Méthode de travail

- **Une tranche à la fois** (voir « Tranches de développement » dans la spec). Ne code rien qui appartient à une tranche suivante ou au hors-périmètre.
- Commence chaque tranche par un plan, que je valide avant tout code.
- La logique pure (calcul des points, classement avec ex æquo, tirage des questions) a des tests automatiques.
- Pendant le développement, la TV est un onglet de navigateur en 1920x1080 ; en soirée, c'est le navigateur du stick.
- Quand le code d'une tranche est prêt, lance les tests automatiques.
- Donne-moi ensuite des instructions pas à pas pour faire moi-même le test de la spec : quoi lancer, quelles URL ouvrir, quoi faire, et ce que je dois observer.
- Attends mon retour. Ne commite jamais sans m'avoir demandé explicitement « Je peux commiter ? ».
- Après chaque commit validé, demande-moi si tu peux pousser sur GitHub (git push).
- Ne t'écarte jamais d'un plan validé sans me demander.
