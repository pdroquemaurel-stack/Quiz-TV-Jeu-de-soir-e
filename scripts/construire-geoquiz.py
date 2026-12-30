"""
Construit le pack de lieux du mode GéoQuiz depuis Wikidata, Wikipédia et Wikimedia Commons
(docs/modes/geoquiz.md, « Contenu »). Jamais exécuté par le serveur.

Usage :
    pip install requests
    py scripts/construire-geoquiz.py      (une demi-heure environ, les réponses sont gardées un jour)

Des monuments et des sites naturels, jamais de villes. Pour chaque lieu, jusqu'à 4 photos, les
meilleures d'abord : les images principales de Wikidata et de Wikipédia, puis les photos
labellisées de Commons. La TV les fait défiler dans cet ordre, sauf choix fait à la main dans la
page d'aperçu.

Résultat :
    data/geoquiz.json            -> les lieux, réécrit en entier à chaque lancement
    scripts/apercu-geoquiz.html  -> page où retirer ou réordonner des photos, ou exclure un lieu

Lus et jamais modifiés par ce script, seulement par la page d'aperçu :
    data/geoquiz-photos.json     -> diaporamas réglés à la main : id du lieu -> fichiers de Commons, dans l'ordre
    data/geoquiz-exclus.json     -> ids des lieux exclus

Après chaque lancement : ouvrir l'aperçu dans Chrome ou Edge, choisir, enregistrer, puis
node scripts/verifier-geoquiz.js
"""

import hashlib
import html
import json
import os
import re
import sys
import tempfile
import time
from collections import Counter
from urllib.parse import unquote

import requests

# Difficulté selon la notoriété (nombre de sitelinks : versions de Wikipédia qui ont un article) :
# bornes de sitelinks et nombre de lieux. Un quota par difficulté, sinon tout le pack serait
# facile. Le plafond de 12 lieux par pays est réparti au prorata : 6, 4 et 2.
DIFFICULTES = {
    1: {"nom": "faciles", "filtre": "?liens > 50", "quota": 250, "max_par_pays": 6},
    2: {"nom": "moyens", "filtre": "?liens >= 25 && ?liens <= 50", "quota": 150, "max_par_pays": 4},
    # En dessous de 10 sitelinks, le lieu est trop obscur pour être deviné.
    3: {"nom": "difficiles", "filtre": "?liens >= 10 && ?liens < 25", "quota": 100, "max_par_pays": 2},
}
LIMITE_PAR_TYPE = 600   # lieux demandés à Wikidata pour chaque type et chaque difficulté
# Largeur de la miniature, en pixels. Commons n'en sert que quelques-unes (… 1280, 1920…)
# et arrondit au-dessus : 1920 est aussi la largeur de la TV.
LARGEUR_PHOTO = 1920
LARGEUR_APERCU = 330    # vignettes de la page d'aperçu
PHOTOS_PAR_LIEU = 4     # photos du diaporama de la TV
PART_NATURE = 0.25      # montagnes, volcans et cascades : au plus un quart de chaque difficulté
PAUSE = 1.5             # secondes entre deux requêtes, pour rester poli
ESSAIS = 5

RACINE = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
PACK = os.path.join(RACINE, "data", "geoquiz.json")
EXCLUS = os.path.join(RACINE, "data", "geoquiz-exclus.json")
CHOIX = os.path.join(RACINE, "data", "geoquiz-photos.json")
APERCU = os.path.join(RACINE, "scripts", "apercu-geoquiz.html")
MODELE = os.path.join(RACINE, "scripts", "apercu-geoquiz-modele.html")

URL_SPARQL = "https://query.wikidata.org/sparql"
URL_WIKIDATA = "https://www.wikidata.org/w/api.php"
URL_COMMONS = "https://commons.wikimedia.org/w/api.php"
URL_WIKIPEDIA = "https://{langue}.wikipedia.org/w/api.php"
# Réponses gardées un jour : relancer le script après un réglage ne redemande pas tout.
CACHE = os.path.join(tempfile.gettempdir(), "quiztv-geoquiz")

session = requests.Session()
# Wikimedia demande un User-Agent explicite. On peut y ajouter une adresse de contact.
session.headers["User-Agent"] = "QuizTV-GeoQuiz/1.0 (jeu de soiree entre amis, usage perso)"

# Grands classiques que les types ci-dessous ratent souvent : titres de l'article français.
# Ils passent en premier, dans la limite des lieux par pays.
INCONTOURNABLES = [
    "Tour Eiffel", "Arc de triomphe de l'Étoile", "Cathédrale Notre-Dame de Paris", "Le Mont-Saint-Michel",
    "Château de Versailles", "Palais du Louvre",
    "Big Ben", "Stonehenge", "Tower Bridge", "Chaussée des Géants", "Palais de Buckingham", "London Eye",
    "Colisée", "Tour de Pise", "Pompéi", "Fontaine de Trevi", "Pont du Rialto", "Basilique Saint-Pierre",
    "Statue de la Liberté", "Pont du Golden Gate", "Maison-Blanche", "Mont Rushmore", "Grand Canyon", "Monument Valley",
    "Porte de Brandebourg", "Château de Neuschwanstein", "Sagrada Família", "Alhambra (Grenade)", "Parthénon",
    "Cathédrale Saint-Basile-le-Bienheureux de Moscou", "Kremlin de Moscou", "Pont Charles", "Parlement hongrois",
    "Atomium", "Manneken-Pis", "La Petite Sirène (Copenhague)", "Sainte-Sophie (Constantinople)", "Pamukkale", "Cappadoce",
    "Grande Muraille", "Cité interdite", "Taj Mahal", "Angkor Vat", "Mont Fuji", "Tour de Tokyo", "Fushimi Inari-taisha",
    "Marina Bay Sands", "Burj Khalifa", "Burj al-Arab", "Pétra", "Sphinx de Gizeh", "Pyramide de Khéops",
    "Machu Picchu", "Chichén Itzá", "Statue du Christ Rédempteur", "Mont du Pain de Sucre", "Salar d'Uyuni",
    "Glacier Perito Moreno", "Parc national de Rapa Nui", "Tour CN", "Château Frontenac", "Opéra de Sydney", "Harbour Bridge", "Uluru/Ayers Rock",
]

# Types « jouables » : le triplet SPARQL qui sélectionne les lieux de chaque type.
# Ni villes, ni îles, ni lacs : leurs photos sont des panoramas ou des vues satellite.
TYPES = {
    "incontournable": (
        "VALUES ?titre { " + " ".join(f'"{titre}"@fr' for titre in INCONTOURNABLES) + " } "
        "?article schema:name ?titre ; schema:isPartOf <https://fr.wikipedia.org/> ; schema:about ?lieu ."
    ),
    "patrimoine mondial": "?lieu wdt:P1435 wd:Q9259 .",
    "monument": "?lieu wdt:P31 wd:Q4989906 .",
    "attraction touristique": "?lieu wdt:P31 wd:Q570116 .",
    "site archéologique": "?lieu wdt:P31 wd:Q839954 .",
    "pont": "?lieu wdt:P31 wd:Q12280 .",
    "lieu de culte": (
        "VALUES ?type { wd:Q16970 wd:Q2977 wd:Q32815 wd:Q44539 wd:Q160742 wd:Q842402 wd:Q5393308 } "
        "?lieu wdt:P31 ?type ."
    ),
    "château ou palais": "VALUES ?type { wd:Q23413 wd:Q751876 wd:Q53536964 wd:Q16560 } ?lieu wdt:P31 ?type .",
    "tour ou gratte-ciel": "VALUES ?type { wd:Q12518 wd:Q11303 } ?lieu wdt:P31 ?type .",
    "montagne": "?lieu wdt:P31 wd:Q8502 .",
    "volcan": "?lieu wdt:P31 wd:Q8072 .",
    "chute d'eau": "?lieu wdt:P31 wd:Q34038 .",
}
TYPES_NATURE = ("montagne", "volcan", "chute d'eau")

# Une fiche Wikidata avec un nombre d'habitants est une ville, un village, une île habitée…
POPULATION = "P1082"
DISPARU = "P576"        # date de démolition, ou d'abandon pour des ruines
NATURE_DU_LIEU = "P31"
TYPES_RUINES = ("patrimoine mondial", "site archéologique")
# Parc national, réserve naturelle, réserve de biosphère, lac, delta, forêt, désert, récif :
# trop vastes, leurs photos montrent des animaux ou un paysage quelconque.
TYPES_TROP_VASTES = {"Q46169", "Q179049", "Q158454", "Q23397", "Q43197", "Q4421", "Q8514", "Q11292"}
NOM_TROP_VASTE = re.compile(r"^(parc national|réserve|forêt|delta|chemins? de|arc géodésique|grande barrière|récif)", re.I)
# Lieux de mémoire tragiques : pas dans un jeu de soirée.
LIEU_TRAGIQUE = re.compile(r"auschwitz|birkenau|camp de concentration|camp d.extermination|genbaku|mémorial", re.I)
IMAGE = "P18"

REQUETE = """
SELECT ?lieu ?nom ?paysNom ?coord ?image ?liens WHERE {{
  {selection}
  ?lieu wdt:P625 ?coord ;
        wdt:P18 ?image ;
        wdt:P17 ?pays ;
        wikibase:sitelinks ?liens .
  FILTER({filtre})
  ?lieu rdfs:label ?nom . FILTER(LANG(?nom) = "fr")
  ?pays rdfs:label ?paysNom . FILTER(LANG(?paysNom) = "fr")
}}
ORDER BY DESC(?liens)
LIMIT {limite}
"""

# Licences libres acceptées : CC BY, CC BY-SA, CC0, domaine public.
LICENCE_LIBRE = re.compile(r"^(cc[ -]by|cc0|cc[ -]zero|public domain|pd\b|domaine public)", re.I)
# Labels donnés par les contributeurs de Commons : image remarquable, image de qualité.
LABELS = "haswbstatement:P6731=Q63348049|P6731=Q63348069"
# Photos écartées d'après leur nom et leurs catégories : prises de trop haut ou de trop loin,
# montages, images anciennes, ou vues prises depuis le lieu au lieu de le montrer.
PHOTO_ECARTEE = re.compile(
    r"satellite|landsat|sentinel-|\bmodis\b|\bnasa\b|\biss\d|from space|aerial|a[ée]rienne|luftbild|"
    r"montage|collage|skyline|panorama|\bmaps?\b|\bplans? of|\bviews? from|vue depuis|"
    r"engraving|gravure|lithograph|painting|postcard|black and white|photochrom|"
    r"\b1[89]\d\d (photograph|in )|scale model|maquette|relief location", re.I)
# Catégories de Commons qui ne sont pas des photos du lieu aujourd'hui : dessins, tableaux, objets
# de musée, scans de livres, images d'archives, plantes, portraits. « PD-old » seul ne suffit pas :
# il décrit aussi le bâtiment photographié (tour Eiffel).
PAS_UNE_PHOTO_DU_LIEU = re.compile(
    r"artworks with|accession number|pd-art|pd-scan|pd-old missing|drawings |historical (images|portrait)|"
    r"national museum of natural history|images of (plants|people|insects)|(insects|butterflies|lepidoptera) of|"
    r"pictures of people|official portrait|people of|presidents? of|voyage à|\(1[89]\d\d(-1[89]\d\d)?\)", re.I)
# Détails et intérieurs : proposés, mais après les photos du lieu entier.
DETAIL = re.compile(
    r"interior|int[ée]rieur|inside|\bdetails?\b|ceiling|plafond|\bdome of|\bnave\b|\baltar|chapel|fresco|mosaic|"
    r"statue|\bbust\b|relief|\bdoor|window|stairs|escalier|corridor|gallery|organ\b|tomb\b|flower|bird|"
    r"people|tourist|portrait|soldier|fireworks|fog\b", re.I)
RAPPORT_MAX = 2.2       # largeur / hauteur : au-delà, c'est un panorama

# Pas de PNG ni de SVG : ce sont presque toujours des cartes, des plans ou des logos.
EXTENSIONS = (".jpg", ".jpeg", ".webp", ".tif", ".tiff")

HOTE_IMAGES = re.compile(r"^https://(upload|thumb)\.wikimedia\.org/")


def demander(url, params):
    """GET avec quelques essais : une erreur réseau persistante arrête le script."""
    cle = hashlib.sha1(json.dumps([url, params], sort_keys=True).encode()).hexdigest()
    en_cache = os.path.join(CACHE, cle + ".json")
    if os.path.exists(en_cache) and time.time() - os.path.getmtime(en_cache) < 86400:
        with open(en_cache, encoding="utf-8") as f:
            return json.load(f)
    for essai in range(1, ESSAIS + 1):
        attente = 15 * essai
        try:
            reponse = session.get(url, params=params, timeout=90)
            if reponse.status_code == 429:
                # Trop de requêtes : le serveur dit combien de temps attendre.
                attente = int(reponse.headers.get("Retry-After", attente))
            reponse.raise_for_status()
            donnees = reponse.json()
            if "error" in donnees:
                raise ValueError(donnees["error"].get("info", "erreur de l'API"))
            os.makedirs(CACHE, exist_ok=True)
            with open(en_cache, "w", encoding="utf-8") as f:
                json.dump(donnees, f)
            time.sleep(PAUSE)
            return donnees
        except (requests.RequestException, ValueError) as erreur:
            message = f"HTTP {erreur.response.status_code}" if getattr(erreur, "response", None) is not None else erreur
            print(f"  essai {essai}/{ESSAIS} raté ({message}), nouvel essai dans {attente} s")
            time.sleep(attente)
    sys.exit(f"Erreur réseau persistante sur {url} : rien n'est écrit.")


def lire_coordonnees(litteral):
    """« Point(2.29 48.85) » -> (48.85, 2.29). None pour un autre astre que la Terre."""
    match = re.fullmatch(r"Point\(([-\d.eE]+) ([-\d.eE]+)\)", litteral)
    if not match:
        return None
    lng, lat = float(match.group(1)), float(match.group(2))
    if not (-90 <= lat <= 90 and -180 <= lng <= 180):
        return None
    return lat, lng


def chercher_candidats(difficulte):
    """Les lieux jouables d'une difficulté, un par id, les plus connus d'abord."""
    candidats = {}
    filtre = DIFFICULTES[difficulte]["filtre"]
    for nom_type, selection in TYPES.items():
        print(f"Wikidata, {DIFFICULTES[difficulte]['nom']} : {nom_type}…")
        requete = REQUETE.format(selection=selection, filtre=filtre, limite=LIMITE_PAR_TYPE)
        donnees = demander(URL_SPARQL, {"query": requete, "format": "json"})
        lignes = donnees["results"]["bindings"]
        for ligne in lignes:
            qid = ligne["lieu"]["value"].rsplit("/", 1)[-1]
            if qid in candidats:
                continue  # plusieurs images ou pays : on garde la première ligne
            coordonnees = lire_coordonnees(ligne["coord"]["value"])
            fichier = unquote(ligne["image"]["value"].rsplit("/", 1)[-1])
            if not coordonnees or not fichier.lower().endswith(EXTENSIONS):
                continue
            candidats[qid] = {
                "qid": qid,
                "nom": ligne["nom"]["value"].strip(),
                "pays": ligne["paysNom"]["value"].strip(),
                "lat": round(coordonnees[0], 4),
                "lng": round(coordonnees[1], 4),
                "fichier": fichier,
                "liens": int(ligne["liens"]["value"]),
                "difficulte": difficulte,
                "type": nom_type,
                "nature": nom_type in TYPES_NATURE,
            }
        print(f"  {len(lignes)} lignes, {len(candidats)} lieux au total")
    return sorted(candidats.values(), key=lambda lieu: (lieu["type"] != "incontournable", -lieu["liens"]))


def texte_brut(valeur):
    """Les métadonnées de Commons sont en HTML : on garde le texte seul."""
    sans_balises = re.sub(r"<[^>]+>", " ", valeur or "")
    return re.sub(r"\s+", " ", html.unescape(sans_balises)).strip()


AUTEUR_MAX = 70
MOTIFS_AUTEUR = (
    r"No machine-readable author provided\. (.+?) assumed",
    r"(?:taken|made) by (.+?)(?: \.| and released)",
    r"original uploader was (.+?) at ",
    r"^(.+?) You are free to use",
)


def nettoyer_auteur(auteur):
    """Le nom seul, sans le mode d'emploi que certains auteurs y ajoutent :
    « No machine-readable author provided. Preslav~commonswiki assumed (…) » -> « Preslav »."""
    for motif in MOTIFS_AUTEUR:
        match = re.search(motif, auteur)
        if match:
            auteur = match.group(1)
            break
    auteur = re.sub(r"\s*\((?: talk |\s*https?:[^)]*)\)", "", auteur.replace("~commonswiki", "")).strip()
    return auteur if len(auteur) <= AUTEUR_MAX else auteur[:AUTEUR_MAX - 1].rstrip() + "…"


def sans_parametres(url):
    """Commons ajoute « ?utm_source=… » aux liens : inutile pour afficher l'image."""
    return url.split("?", 1)[0]


def par_lots(liste, taille=50):
    return [liste[i:i + taille] for i in range(0, len(liste), taille)]


def nom_fichier(titre):
    """« File:Tour_Eiffel.jpg » -> « Tour Eiffel.jpg », le nom sous lequel Commons répond."""
    return titre.removeprefix("File:").replace("_", " ")


def valeurs(proprietes, propriete):
    return [p["mainsnak"]["datavalue"]["value"] for p in proprietes.get(propriete, []) if "datavalue" in p["mainsnak"]]


def lieu_jouable(lieu, proprietes):
    """Ni ville, ni lieu disparu (les ruines, si), ni zone trop vaste, ni lieu tragique."""
    if LIEU_TRAGIQUE.search(lieu["nom"]):
        return False
    if lieu["type"] == "incontournable":
        return True
    if POPULATION in proprietes or (DISPARU in proprietes and lieu["type"] not in TYPES_RUINES):
        return False
    types = {valeur["id"] for valeur in valeurs(proprietes, NATURE_DU_LIEU)}
    return not types & TYPES_TROP_VASTES and not NOM_TROP_VASTE.search(lieu["nom"])


def lire_fiches(lieux):
    """Fiches Wikidata d'un lot : écarte les lieux injouables, ajoute images et articles."""
    donnees = demander(URL_WIKIDATA, {
        "action": "wbgetentities",
        "format": "json",
        "ids": "|".join(lieu["qid"] for lieu in lieux),
        "props": "claims|sitelinks",
        "sitefilter": "frwiki|enwiki",
    })
    gardes = []
    for lieu in lieux:
        fiche = donnees["entities"].get(lieu["qid"], {})
        proprietes = fiche.get("claims", {})
        if not lieu_jouable(lieu, proprietes):
            continue
        images = valeurs(proprietes, IMAGE)
        articles = {site: lien["title"] for site, lien in fiche.get("sitelinks", {}).items()}
        gardes.append({**lieu, "fichiers": images, "articles": articles})
    return gardes


def ajouter_images_wikipedia(lieux):
    """L'image principale des articles français et anglais, quand elle est libre."""
    for langue in ("fr", "en"):
        par_titre = {lieu["articles"][f"{langue}wiki"]: lieu for lieu in lieux if f"{langue}wiki" in lieu["articles"]}
        if not par_titre:
            continue
        donnees = demander(URL_WIKIPEDIA.format(langue=langue), {
            "action": "query",
            "format": "json",
            "formatversion": "2",
            "titles": "|".join(par_titre),
            "prop": "pageimages",
            "piprop": "name",
            "pilimit": "50",
            "pilicense": "free",
        })
        for page in donnees["query"]["pages"]:
            if page["title"] in par_titre and page.get("pageimage"):
                par_titre[page["title"]]["fichiers"].append(page["pageimage"])


def chercher_photos(qid, filtre, limite):
    """Fichiers de Commons marqués comme montrant ce lieu (« dépeint »)."""
    donnees = demander(URL_COMMONS, {
        "action": "query",
        "format": "json",
        "formatversion": "2",
        "list": "search",
        "srnamespace": "6",
        "srlimit": limite,
        "srsearch": f"haswbstatement:P180={qid} filetype:bitmap filew:>{LARGEUR_PHOTO - 1} {filtre}".strip(),
    })
    return [resultat["title"] for resultat in donnees["query"]["search"]]


def infos_photos(fichiers):
    """{ fichier: {fichier, image, apercu, auteur, licence, largeur, hauteur, labels, categories} }."""
    infos = {}
    for lot in par_lots(list(dict.fromkeys(fichiers))):
        donnees = demander(URL_COMMONS, {
            "action": "query",
            "format": "json",
            "formatversion": "2",
            "titles": "|".join(f"File:{fichier}" for fichier in lot),
            "prop": "imageinfo",
            "iiprop": "url|size|extmetadata",
            "iiurlwidth": LARGEUR_PHOTO,
            "iiextmetadatafilter": "Artist|LicenseShortName|Assessments|Categories",
        })
        for page in donnees["query"]["pages"]:
            if "imageinfo" not in page:
                continue
            info = page["imageinfo"][0]
            meta = {cle: texte_brut(valeur.get("value")) for cle, valeur in info.get("extmetadata", {}).items()}
            image = sans_parametres(info.get("thumburl") or info.get("url"))
            fichier = nom_fichier(page["title"])
            infos[fichier] = {
                "fichier": fichier,
                "image": image,
                "apercu": image.replace(f"/{LARGEUR_PHOTO}px-", f"/{LARGEUR_APERCU}px-"),
                "auteur": nettoyer_auteur(meta.get("Artist", "")),
                "licence": meta.get("LicenseShortName", ""),
                "largeur": info["width"],
                "hauteur": info["height"],
                "labels": meta.get("Assessments", ""),
                "categories": meta.get("Categories", ""),
            }
    return infos


def photo_utilisable(info):
    return (
        info is not None
        and info["fichier"].lower().endswith(EXTENSIONS)
        and HOTE_IMAGES.match(info["image"])
        and info["auteur"] != ""
        and LICENCE_LIBRE.match(info["licence"])
        and info["largeur"] >= LARGEUR_PHOTO
        and info["largeur"] / info["hauteur"] <= RAPPORT_MAX
        and not PHOTO_ECARTEE.search(info["fichier"] + "|" + info["categories"])
        and not PAS_UNE_PHOTO_DU_LIEU.search(info["categories"])
    )


def note_photo(info, principales):
    """Plus la note est haute, plus la photo a de chances de bien montrer le lieu."""
    note = 0
    if info["fichier"] in principales:
        # Choisie par Wikidata ou Wikipédia pour représenter le lieu. Un label ne garantit que
        # la beauté : un ferry devant la statue de la Liberté, un plafond de la Sagrada Família…
        note += 4 + principales.count(info["fichier"])
    if "featured" in info["labels"]:
        note += 3
    elif "quality" in info["labels"]:
        note += 2
    if DETAIL.search(info["fichier"]):
        note -= 3
    if info["hauteur"] > info["largeur"]:
        note -= 1       # une photo en hauteur ne remplit pas la TV
    return note


def sans_retouche(fichier):
    """« Tour (cropped).jpg » et « Tour.jpg » sont la même photo : une seule dans le diaporama."""
    return re.sub(r"[\s(]*(cropped|crop|edit(ed)?\s?\d*)\)?(?=\.)", "", fichier, flags=re.I).lower()


def ajouter_photos(lieux):
    """Donne à chaque lieu du lot ses photos utilisables, la meilleure d'abord."""
    ajouter_images_wikipedia(lieux)
    for lieu in lieux:
        lieu["principales"] = [nom_fichier(fichier) for fichier in lieu["fichiers"]]
        lieu["trouvees"] = [nom_fichier(titre) for titre in chercher_photos(lieu["qid"], LABELS, 12)]
    infos = infos_photos([f for lieu in lieux for f in lieu["principales"] + lieu["trouvees"]])

    def utilisables(lieu):
        fichiers = dict.fromkeys(lieu["principales"] + lieu["trouvees"])
        return [infos[f] for f in fichiers if photo_utilisable(infos.get(f))]

    # Trop peu de choix : on complète avec des photos sans label.
    pauvres = [lieu for lieu in lieux if len(utilisables(lieu)) < PHOTOS_PAR_LIEU]
    for lieu in pauvres:
        lieu["trouvees"] += [nom_fichier(titre) for titre in chercher_photos(lieu["qid"], "", 12)]
    infos.update(infos_photos([f for lieu in pauvres for f in lieu["trouvees"] if f not in infos]))

    for lieu in lieux:
        photos = sorted(utilisables(lieu), key=lambda info: -note_photo(info, lieu["principales"]))
        uniques = {}
        for photo in photos:
            uniques.setdefault(sans_retouche(photo["fichier"]), photo)
        lieu["photos"] = list(uniques.values())[:PHOTOS_PAR_LIEU]


def choisir_lieux(candidats, quota, max_par_pays):
    """Les plus connus d'abord, max_par_pays par pays, avec au moins une bonne photo."""
    gardes = []
    par_pays = Counter()
    rejets = Counter()
    max_nature = int(quota * PART_NATURE)
    for lot in par_lots(candidats):
        if len(gardes) >= quota:
            break
        # Inutile de chercher des photos pour un pays déjà complet.
        lot = [lieu for lieu in lot if par_pays[lieu["pays"]] < max_par_pays]
        if sum(lieu["nature"] for lieu in gardes) >= max_nature:
            lot = [lieu for lieu in lot if not lieu["nature"]]
        if not lot:
            continue
        lieux = lire_fiches(lot)
        rejets["ville, zone trop vaste ou lieu disparu"] += len(lot) - len(lieux)
        if lieux:
            ajouter_photos(lieux)
        for lieu in lieux:
            if not lieu["photos"]:
                rejets["aucune bonne photo"] += 1
                continue
            if len(gardes) >= quota or par_pays[lieu["pays"]] >= max_par_pays:
                continue
            if lieu["nature"] and sum(garde["nature"] for garde in gardes) >= max_nature:
                continue
            par_pays[lieu["pays"]] += 1
            gardes.append(lieu)
        print(f"Photos : {len(gardes)}/{quota} lieux gardés", flush=True)
    for raison, nombre in rejets.items():
        print(f"  écartés : {nombre} ({raison})")
    return gardes


def majuscule_initiale(texte):
    """Wikidata écrit « parc national de… » : on affiche « Parc national de… »."""
    return texte[:1].upper() + texte[1:]


def diaporama(lieu, choix):
    """Les photos du lieu dans l'ordre réglé à la main, sinon toutes, la mieux notée d'abord."""
    par_fichier = {photo["fichier"]: photo for photo in lieu["photos"]}
    choisies = [par_fichier[f] for f in choix.get(id_lieu(lieu), []) if f in par_fichier]
    return choisies or lieu["photos"]


def vers_pack(lieu, choix):
    """Le lieu tel que le jeu le lit."""
    champs = ("image", "auteur", "licence")
    return {
        "id": id_lieu(lieu),
        "nom": majuscule_initiale(lieu["nom"]),
        "pays": majuscule_initiale(lieu["pays"]),
        "lat": lieu["lat"],
        "lng": lieu["lng"],
        "difficulte": lieu["difficulte"],
        "photos": [{champ: photo[champ] for champ in champs} for photo in diaporama(lieu, choix)],
    }


def id_lieu(lieu):
    return "l" + lieu["qid"][1:]


def lire_json(chemin, defaut):
    if not os.path.exists(chemin):
        return defaut
    with open(chemin, encoding="utf-8") as f:
        return json.load(f)


def ecrire_pack(pack):
    # Un lieu par ligne : les différences restent lisibles dans git.
    lignes = ",\n".join("  " + json.dumps(lieu, ensure_ascii=False) for lieu in pack)
    with open(PACK, "w", encoding="utf-8", newline="\n") as f:
        f.write(f"[\n{lignes}\n]\n")


def ecrire_apercu(lieux, pack, choix, exclus):
    """Page où régler le diaporama de chaque lieu : modèle dans scripts/apercu-geoquiz-modele.html."""
    champs = ("fichier", "image", "apercu", "auteur", "licence", "labels")
    donnees = {
        "version": int(time.time()),
        "choix": choix,
        # Un lieu exclu peut avoir quitté le pack.
        "exclus": [identifiant for identifiant in exclus if any(lieu["id"] == identifiant for lieu in pack)],
        "lieux": [
            {**entree, "photos": [{champ: photo[champ] for champ in champs} for photo in lieu["photos"]]}
            for lieu, entree in zip(lieux, pack)
        ],
    }
    with open(MODELE, encoding="utf-8") as f:
        modele = f.read()
    # « </ » dans un nom fermerait la balise script.
    contenu = json.dumps(donnees, ensure_ascii=False).replace("</", "<\\/")
    with open(APERCU, "w", encoding="utf-8", newline="\n") as f:
        f.write(modele.replace("/*DONNEES*/null", contenu))


def main():
    choix = lire_json(CHOIX, {})
    exclus = lire_json(EXCLUS, [])
    lieux = []
    deja_pris = set()
    for difficulte, reglage in DIFFICULTES.items():
        candidats = [lieu for lieu in chercher_candidats(difficulte) if lieu["qid"] not in deja_pris]
        gardes = choisir_lieux(candidats, reglage["quota"], reglage["max_par_pays"])
        if len(gardes) < reglage["quota"]:
            print(f"Attention : seulement {len(gardes)} lieux {reglage['nom']} sur {reglage['quota']}.")
        lieux += gardes
        deja_pris |= {lieu["qid"] for lieu in gardes}
    pack = [vers_pack(lieu, choix) for lieu in lieux]
    ecrire_pack(pack)
    ecrire_apercu(lieux, pack, choix, exclus)
    par_difficulte = Counter(lieu["difficulte"] for lieu in lieux)
    pays = len({lieu["pays"] for lieu in lieux})
    print(f"{len(lieux)} lieux écrits dans data/geoquiz.json ({pays} pays ; "
          f"faciles {par_difficulte[1]}, moyens {par_difficulte[2]}, difficiles {par_difficulte[3]}).")
    print("Aperçu : scripts/apercu-geoquiz.html")


if __name__ == "__main__":
    main()
