// Construit les questions en images du quiz : data/questions-images.json et public/images-quiz/.
//   node scripts/construire-questions-images.js
// - drapeaux : SVG du projet flag-icons (licence MIT), copiés dans public/images-quiz/drapeaux/ ;
// - silhouettes : dessinées depuis Natural Earth (domaine public), dans public/images-quiz/pays/ ;
// - monuments et tableaux : image principale de l'article de Wikipédia en français, gardée
//   seulement si elle est sur Wikimedia Commons (donc libre), avec son auteur et sa licence.
// Relancer ne retélécharge que ce qui manque. Une ligne : ce qu'on montre, le niveau, trois fausses réponses.
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const DRAPEAUX_URL = 'https://cdn.jsdelivr.net/npm/flag-icons@7.2.3/flags/4x3/';
const PAYS_URL = 'https://cdn.jsdelivr.net/gh/nvkelso/natural-earth-vector@v5.1.2/geojson/ne_50m_admin_0_countries.geojson';
const API = 'https://fr.wikipedia.org/w/api.php';
const ENTETES = { 'User-Agent': 'QuizTV/1.0 (jeu de soiree entre amis)' };
const LARGEUR_PHOTO = 1280;

// code du pays | nom | niveau | fausses réponses
const DRAPEAUX = `
fr|La France|1|L'Italie|Les Pays-Bas|La Russie
it|L'Italie|1|L'Irlande|La France|Le Mexique
de|L'Allemagne|1|La Belgique|L'Autriche|La Lituanie
be|La Belgique|1|L'Allemagne|La Roumanie|L'Espagne
es|L'Espagne|1|Le Portugal|Le Mexique|La Colombie
pt|Le Portugal|1|L'Espagne|Le Maroc|L'Italie
gb|Le Royaume-Uni|1|L'Australie|Les États-Unis|L'Islande
us|Les États-Unis|1|Le Liberia|Le Royaume-Uni|La Malaisie
ca|Le Canada|1|Le Pérou|La Suisse|Le Danemark
jp|Le Japon|1|Le Bangladesh|La Corée du Sud|La Chine
cn|La Chine|1|Le Vietnam|La Turquie|La Corée du Nord
br|Le Brésil|1|L'Argentine|La Bolivie|La Jamaïque
ch|La Suisse|1|Le Danemark|L'Autriche|La Géorgie
ma|Le Maroc|1|La Tunisie|La Turquie|L'Algérie
tr|La Turquie|1|La Tunisie|L'Algérie|Le Pakistan
dz|L'Algérie|1|La Tunisie|Le Pakistan|Le Maroc
tn|La Tunisie|1|La Turquie|Le Maroc|L'Algérie
gr|La Grèce|1|L'Uruguay|La Finlande|Israël
se|La Suède|1|La Finlande|Le Danemark|L'Ukraine
ar|L'Argentine|1|L'Uruguay|Le Honduras|La Grèce
ie|L'Irlande|2|L'Italie|La Côte d'Ivoire|Le Mexique
nl|Les Pays-Bas|2|Le Luxembourg|La France|La Russie
at|L'Autriche|2|La Lettonie|La Pologne|Le Danemark
pl|La Pologne|2|Monaco|L'Indonésie|L'Autriche
dk|Le Danemark|2|La Norvège|La Suisse|L'Autriche
no|La Norvège|2|L'Islande|Le Danemark|Le Royaume-Uni
fi|La Finlande|2|La Suède|L'Islande|La Grèce
ua|L'Ukraine|2|La Suède|Le Kazakhstan|La Bosnie-Herzégovine
in|L'Inde|2|Le Niger|L'Irlande|Le Bangladesh
kr|La Corée du Sud|2|Le Japon|La Corée du Nord|Taïwan
au|L'Australie|2|La Nouvelle-Zélande|Le Royaume-Uni|Les Fidji
za|L'Afrique du Sud|2|Le Kenya|La Jamaïque|Le Zimbabwe
eg|L'Égypte|2|La Syrie|L'Irak|Le Yémen
sn|Le Sénégal|2|Le Mali|Le Cameroun|La Guinée
ci|La Côte d'Ivoire|2|L'Irlande|Le Niger|L'Inde
cm|Le Cameroun|2|Le Sénégal|Le Mali|Le Ghana
mx|Le Mexique|2|L'Italie|L'Irlande|Le Pérou
cu|Cuba|2|Porto Rico|La République tchèque|Le Chili
jm|La Jamaïque|2|L'Afrique du Sud|La Tanzanie|Le Brésil
cl|Le Chili|2|Le Texas|Cuba|Le Panama
hr|La Croatie|2|La Serbie|La Slovaquie|La Slovénie
cz|La République tchèque|2|La Slovaquie|Cuba|La Pologne
hu|La Hongrie|2|La Bulgarie|L'Italie|L'Iran
ro|La Roumanie|2|Le Tchad|La Moldavie|La Belgique
il|Israël|2|La Grèce|La Finlande|La Somalie
sa|L'Arabie saoudite|2|Le Pakistan|L'Iran|La Libye
vn|Le Vietnam|2|La Chine|Le Maroc|La Turquie
lb|Le Liban|2|L'Autriche|Le Canada|Chypre
cy|Chypre|3|Malte|Le Kosovo|Le Liban
np|Le Népal|2|Le Bhoutan|Le Sri Lanka|Le Bangladesh
is|L'Islande|3|La Norvège|Le Royaume-Uni|Les îles Féroé
co|La Colombie|3|L'Équateur|Le Venezuela|La Roumanie
ve|Le Venezuela|3|La Colombie|L'Équateur|La Bolivie
pe|Le Pérou|3|Le Canada|L'Autriche|La Bolivie
uy|L'Uruguay|3|La Grèce|L'Argentine|Le Paraguay
ke|Le Kenya|3|Le Malawi|L'Ouganda|L'Afrique du Sud
gh|Le Ghana|3|La Guinée|L'Éthiopie|La Bolivie
et|L'Éthiopie|3|Le Ghana|Le Mali|Le Rwanda
ml|Le Mali|3|La Guinée|Le Sénégal|Le Cameroun
td|Le Tchad|3|La Roumanie|La Moldavie|Andorre
mg|Madagascar|3|Le Bénin|Oman|La Bulgarie
id|L'Indonésie|3|La Pologne|Singapour|L'Autriche
th|La Thaïlande|3|Le Costa Rica|Le Laos|Le Cambodge
kh|Le Cambodge|3|La Thaïlande|Le Laos|La Birmanie
bd|Le Bangladesh|3|Le Japon|Les Palaos|Le Pakistan
pk|Le Pakistan|3|L'Algérie|L'Arabie saoudite|Les Maldives
lk|Le Sri Lanka|3|Le Bhoutan|Le Népal|L'Inde
bt|Le Bhoutan|3|Le pays de Galles|Le Sri Lanka|Le Népal
kz|Le Kazakhstan|3|L'Ouzbékistan|La Mongolie|L'Ukraine
mn|La Mongolie|3|Le Kazakhstan|Le Kirghizistan|La Chine
qa|Le Qatar|3|Bahreïn|La Lettonie|Les Émirats arabes unis
bg|La Bulgarie|3|La Hongrie|L'Iran|L'Italie
ee|L'Estonie|3|La Lettonie|La Lituanie|Le Botswana
lv|La Lettonie|3|L'Autriche|Le Qatar|L'Estonie
al|L'Albanie|3|Le Monténégro|La Serbie|La Macédoine du Nord
sc|Les Seychelles|3|L'île Maurice|Les Comores|Le Vanuatu
mu|L'île Maurice|3|Les Seychelles|La Gambie|Les Comores
pg|La Papouasie-Nouvelle-Guinée|3|Le Timor oriental|Les Samoa|Le Vanuatu
mz|Le Mozambique|3|L'Angola|Le Zimbabwe|Le Timor oriental
nz|La Nouvelle-Zélande|2|L'Australie|Les Fidji|Les Samoa
`;

// code ISO à 3 lettres | nom | niveau | fausses réponses
const PAYS = `
FRA|La France|1|L'Allemagne|L'Espagne|La Pologne
ITA|L'Italie|1|La Grèce|La Croatie|Le Portugal
ESP|L'Espagne|1|La Turquie|La France|L'Italie
GBR|Le Royaume-Uni|1|L'Irlande|La Norvège|Le Danemark
USA|Les États-Unis|1|Le Canada|La Russie|L'Australie
AUS|L'Australie|1|Le Brésil|L'Inde|L'Afrique du Sud
BRA|Le Brésil|1|L'Argentine|L'Inde|Le Pérou
IND|L'Inde|1|L'Arabie saoudite|Le Pakistan|La Thaïlande
JPN|Le Japon|1|L'Indonésie|Les Philippines|La Nouvelle-Zélande
RUS|La Russie|1|Le Canada|La Chine|Le Kazakhstan
CHN|La Chine|2|La Mongolie|Les États-Unis|L'Iran
CAN|Le Canada|2|La Russie|Le Groenland|La Norvège
DEU|L'Allemagne|2|La Pologne|L'Autriche|La République tchèque
PRT|Le Portugal|2|L'Irlande|Israël|La Tunisie
GRC|La Grèce|2|La Turquie|La Croatie|L'Italie
TUR|La Turquie|2|L'Iran|L'Espagne|L'Ukraine
NOR|La Norvège|2|La Suède|La Finlande|L'Islande
SWE|La Suède|2|La Finlande|La Norvège|Le Danemark
ISL|L'Islande|2|L'Irlande|Cuba|La Finlande
IRL|L'Irlande|2|L'Islande|Le Portugal|Le Danemark
CHL|Le Chili|2|L'Argentine|La Norvège|Le Vietnam
ARG|L'Argentine|2|Le Chili|Le Pérou|L'Uruguay
MEX|Le Mexique|2|Le Guatemala|La Colombie|Cuba
CUB|Cuba|2|La Jamaïque|Madagascar|Haïti
EGY|L'Égypte|2|La Libye|L'Algérie|Le Soudan
MDG|Madagascar|2|Le Sri Lanka|Le Mozambique|Taïwan
MAR|Le Maroc|2|L'Algérie|La Tunisie|La Mauritanie
DZA|L'Algérie|2|La Libye|Le Mali|L'Égypte
NZL|La Nouvelle-Zélande|2|Le Japon|Les Philippines|Le Royaume-Uni
IDN|L'Indonésie|2|Les Philippines|La Malaisie|Le Japon
CHE|La Suisse|2|L'Autriche|La Belgique|Le Luxembourg
BEL|La Belgique|2|Les Pays-Bas|La Suisse|Le Luxembourg
ZAF|L'Afrique du Sud|3|La Namibie|L'Angola|Le Botswana
SOM|La Somalie|3|L'Éthiopie|Oman|Le Kenya
SAU|L'Arabie saoudite|3|L'Iran|L'Algérie|Le Yémen
IRN|L'Iran|3|L'Irak|L'Afghanistan|La Turquie
POL|La Pologne|3|L'Allemagne|La Roumanie|La Hongrie
FIN|La Finlande|3|La Suède|La Norvège|L'Estonie
HRV|La Croatie|3|La Bosnie-Herzégovine|La Slovénie|La Grèce
DNK|Le Danemark|3|Les Pays-Bas|L'Estonie|L'Irlande
NLD|Les Pays-Bas|3|La Belgique|Le Danemark|L'Estonie
VNM|Le Vietnam|3|La Thaïlande|Le Laos|Le Chili
THA|La Thaïlande|3|Le Vietnam|La Birmanie|La Malaisie
KOR|La Corée du Sud|3|La Corée du Nord|Le Portugal|Taïwan
PHL|Les Philippines|3|L'Indonésie|Le Japon|La Malaisie
PER|Le Pérou|3|L'Équateur|La Bolivie|La Colombie
COL|La Colombie|3|Le Venezuela|Le Pérou|L'Équateur
TUN|La Tunisie|3|Israël|Le Portugal|Le Togo
SEN|Le Sénégal|3|La Guinée|Le Ghana|Le Bénin
CIV|La Côte d'Ivoire|3|Le Ghana|Le Burkina Faso|Le Cameroun
CMR|Le Cameroun|3|Le Nigeria|Le Gabon|Le Tchad
UKR|L'Ukraine|3|La Pologne|La Turquie|La Roumanie
ROU|La Roumanie|3|La Bulgarie|La Hongrie|La Pologne
AUT|L'Autriche|3|La Suisse|La Hongrie|La République tchèque
MLI|Le Mali|3|Le Niger|Le Tchad|La Mauritanie
LKA|Le Sri Lanka|3|Madagascar|Taïwan|Chypre
`;

// titre de l'article | bonne réponse | niveau | fausses réponses | question (facultative)
const MONUMENTS = `
Tour Eiffel|Paris|1|Las Vegas|Tokyo|Prague|Dans quelle ville se trouve cette tour ?
Colisée|Le Colisée|1|Les arènes de Nîmes|Le Panthéon|Le Parthénon
Statue de la Liberté|New York|1|Boston|Washington|Philadelphie|Dans quelle ville se trouve cette statue ?
Tour de Pise|La tour de Pise|1|La tour de Bologne|Le campanile de Venise|La tour de Babel
Taj Mahal|L'Inde|1|L'Iran|Le Pakistan|La Turquie|Dans quel pays se trouve ce monument ?
Big Ben|Londres|1|Édimbourg|Dublin|Ottawa|Dans quelle ville se trouve cette horloge ?
Mont-Saint-Michel|Le Mont-Saint-Michel|1|Saint-Malo|Carcassonne|Rocamadour|Quel est ce lieu ?
Arc de triomphe de l'Étoile|L'arc de triomphe|1|La porte Saint-Denis|La porte de Brandebourg|L'arc de Titus
Pyramide de Khéops|L'Égypte|1|Le Mexique|Le Soudan|Le Pérou|Dans quel pays se trouve ce monument ?
Grande Muraille|La Chine|1|Le Japon|La Mongolie|La Corée du Sud|Dans quel pays se trouve ce monument ?
Opéra de Sydney|Sydney|1|Melbourne|Singapour|Oslo|Dans quelle ville se trouve ce bâtiment ?
Château de Versailles|Le château de Versailles|1|Le château de Chantilly|Le Louvre|Vaux-le-Vicomte
Machu Picchu|Le Machu Picchu|2|Chichén Itzá|Tikal|Pétra|Quel est ce lieu ?
Sagrada Família|Barcelone|2|Madrid|Séville|Lisbonne|Dans quelle ville se trouve cette église ?
Porte de Brandebourg|Berlin|2|Vienne|Munich|Budapest|Dans quelle ville se trouve ce monument ?
Acropole d'Athènes|Athènes|2|Rome|Istanbul|Syracuse|Dans quelle ville se trouve ce site ?
Christ Rédempteur|Rio de Janeiro|2|São Paulo|Lisbonne|Buenos Aires|Dans quelle ville se trouve cette statue ?
Golden Gate Bridge|San Francisco|2|New York|Vancouver|Lisbonne|Dans quelle ville se trouve ce pont ?
Tower Bridge|Le Tower Bridge|2|Le pont de Brooklyn|Le pont Charles|Le London Bridge|Quel est ce pont ?
Atomium|Bruxelles|2|Anvers|Rotterdam|Luxembourg|Dans quelle ville se trouve ce monument ?
Basilique du Sacré-Cœur de Montmartre|Le Sacré-Cœur|2|La Madeleine|Le Panthéon|Notre-Dame de la Garde
Pont du Gard|Le pont du Gard|2|Le pont d'Avignon|L'aqueduc de Ségovie|Le pont Valentré
Château de Chambord|Le château de Chambord|2|Le château de Chenonceau|Le château de Blois|Le château d'Amboise
Château de Chenonceau|Le château de Chenonceau|2|Le château de Chambord|Le château d'Azay-le-Rideau|Le château d'Ussé
Cité de Carcassonne|Carcassonne|2|Avignon|Aigues-Mortes|Provins|Quelle est cette cité ?
Viaduc de Millau|Le viaduc de Millau|2|Le pont de Normandie|Le viaduc de Garabit|Le pont de Tancarville|Quel est cet ouvrage ?
Pyramide du Louvre|Le Louvre|1|Le musée d'Orsay|Beaubourg|Le Grand Palais|Quel musée a cette entrée ?
Stonehenge|Stonehenge|2|Carnac|Newgrange|Filitosa|Quel est ce site ?
Mosquée bleue|Istanbul|2|Le Caire|Marrakech|Ispahan|Dans quelle ville se trouve cette mosquée ?
Palais de Westminster|Le palais de Westminster|2|Buckingham Palace|La tour de Londres|Le château de Windsor
Alhambra|Grenade|3|Cordoue|Séville|Tolède|Dans quelle ville d'Espagne se trouve ce palais ?
Château de Neuschwanstein|L'Allemagne|2|L'Autriche|La Suisse|La Roumanie|Dans quel pays se trouve ce château ?
Angkor Vat|Le Cambodge|3|La Thaïlande|La Birmanie|L'Indonésie|Dans quel pays se trouve ce temple ?
Borobudur|L'Indonésie|3|Le Cambodge|Le Sri Lanka|L'Inde|Dans quel pays se trouve ce temple ?
Tours Petronas|Kuala Lumpur|3|Singapour|Bangkok|Dubaï|Dans quelle ville se trouvent ces tours ?
Pont du Rialto|Venise|2|Florence|Vérone|Bologne|Dans quelle ville se trouve ce pont ?
Ponte Vecchio|Florence|3|Venise|Pise|Rome|Dans quelle ville se trouve ce pont ?
Pont Charles|Prague|3|Budapest|Vienne|Cracovie|Dans quelle ville se trouve ce pont ?
Parlement hongrois|Budapest|3|Vienne|Prague|Bucarest|Dans quelle ville se trouve ce bâtiment ?
Musée Guggenheim (Bilbao)|Bilbao|3|Barcelone|Valence|New York|Dans quelle ville se trouve ce musée ?
Khazneh|La Jordanie|3|L'Égypte|Le Liban|La Syrie|Dans quel pays se trouve ce monument ?
Moaï|L'île de Pâques|1|Tahiti|Hawaï|Les Marquises|Où se trouvent ces statues ?
Chichén Itzá|Le Mexique|3|Le Pérou|Le Guatemala|La Bolivie|Dans quel pays se trouve ce site ?
Cathédrale Saint-Basile-le-Bienheureux de Moscou|Moscou|2|Saint-Pétersbourg|Kiev|Varsovie|Dans quelle ville se trouve cette église ?
Space Needle|Seattle|3|Toronto|Chicago|Denver|Dans quelle ville se trouve cette tour ?
Mont Rushmore|Lincoln|2|Kennedy|Franklin|Wilson|Quel président figure ici avec Washington, Jefferson et Roosevelt ?
Marina Bay Sands|Singapour|3|Hong Kong|Macao|Bangkok|Dans quelle ville se trouve ce bâtiment ?
Potala|Le Tibet|3|Le Népal|Le Bhoutan|La Mongolie|Dans quelle région se trouve ce palais ?
Fushimi Inari-taisha|Le Japon|2|La Chine|La Corée du Sud|Le Vietnam|Dans quel pays se trouve ce sanctuaire ?
Phare de Cordouan|Le phare de Cordouan|3|Le phare d'Ar-Men|Le phare des Baleines|Le phare de la Jument|Quel est ce phare ?
Palais idéal|Le palais idéal|3|Le Palais Bulles|La maison Picassiette|Le palais Garnier|Quel est ce monument, bâti par un facteur ?
`;

const TABLEAUX = `
La Joconde|Léonard de Vinci|1|Michel-Ange|Raphaël|Botticelli
La Nuit étoilée|Vincent van Gogh|1|Claude Monet|Paul Gauguin|Paul Cézanne
Le Cri|Edvard Munch|1|Gustav Klimt|Egon Schiele|Vassily Kandinsky
La Cène (Léonard de Vinci)|Léonard de Vinci|1|Le Caravage|Raphaël|Titien
La Liberté guidant le peuple|Eugène Delacroix|1|Jacques-Louis David|Théodore Géricault|Gustave Courbet
Les Tournesols|Vincent van Gogh|1|Paul Gauguin|Henri Matisse|Paul Cézanne
La Jeune Fille à la perle|Johannes Vermeer|2|Rembrandt|Frans Hals|Rubens
La Naissance de Vénus (Botticelli)|Botticelli|2|Raphaël|Léonard de Vinci|Titien
Le Baiser (Klimt)|Gustav Klimt|2|Egon Schiele|Alfons Mucha|Edvard Munch
Impression, soleil levant|Claude Monet|2|William Turner|Auguste Renoir|Alfred Sisley
Le Radeau de La Méduse|Théodore Géricault|2|Eugène Delacroix|Gustave Courbet|Jacques-Louis David
Bal du moulin de la Galette|Auguste Renoir|2|Édouard Manet|Edgar Degas|Toulouse-Lautrec
Le Déjeuner sur l'herbe|Édouard Manet|2|Claude Monet|Gustave Courbet|Auguste Renoir
Le Sacre de Napoléon|Jacques-Louis David|2|Ingres|Eugène Delacroix|Antoine-Jean Gros
Bonaparte franchissant le Grand-Saint-Bernard|Napoléon Bonaparte|1|Louis XIV|La Fayette|Murat|Qui est représenté sur ce tableau ?
La Création d'Adam|Michel-Ange|2|Raphaël|Léonard de Vinci|Giotto
La Ronde de nuit|Rembrandt|2|Johannes Vermeer|Frans Hals|Rubens
Les Ménines|Diego Vélasquez|2|Francisco de Goya|Le Greco|Zurbarán
La Laitière (Vermeer)|Johannes Vermeer|2|Rembrandt|Pieter Brueghel|Chardin
La Grande Vague de Kanagawa|Hokusai|2|Hiroshige|Utamaro|Kurosawa
L'Angélus (Millet)|Jean-François Millet|3|Gustave Courbet|Camille Corot|Jules Breton
Des glaneuses|Jean-François Millet|3|Camille Pissarro|Gustave Courbet|Rosa Bonheur
La Chambre de Van Gogh à Arles|Vincent van Gogh|2|Paul Gauguin|Pierre Bonnard|Henri Matisse
Olympia (Manet)|Édouard Manet|3|Edgar Degas|Ingres|Gustave Courbet
La Grande Odalisque|Ingres|3|Eugène Delacroix|Édouard Manet|François Boucher
Tres de mayo|Francisco de Goya|3|Diego Vélasquez|Eugène Delacroix|Pablo Picasso
Les Raboteurs de parquet|Gustave Caillebotte|3|Edgar Degas|Édouard Manet|Gustave Courbet
Un dimanche après-midi à l'Île de la Grande Jatte|Georges Seurat|3|Paul Signac|Claude Monet|Camille Pissarro
Les Époux Arnolfini|Jan van Eyck|3|Jérôme Bosch|Hans Holbein|Rogier van der Weyden
Le Jardin des délices|Jérôme Bosch|3|Pieter Brueghel|Jan van Eyck|Salvador Dalí
La Tour de Babel (Brueghel)|Pieter Brueghel|3|Jérôme Bosch|Rembrandt|Rubens
Les Ambassadeurs|Hans Holbein|3|Jan van Eyck|Albrecht Dürer|Titien
Le Voyageur contemplant une mer de nuages|Caspar David Friedrich|3|William Turner|John Constable|Arnold Böcklin
Les Hasards heureux de l'escarpolette|Fragonard|3|Antoine Watteau|François Boucher|Chardin
Le Tricheur à l'as de carreau|Georges de La Tour|3|Le Caravage|Paul Cézanne|Louis Le Nain
Portrait de Louis XIV en costume de sacre|Louis XIV|1|Louis XVI|Henri IV|François Ier|Qui est représenté sur ce tableau ?
L'École d'Athènes|Raphaël|3|Michel-Ange|Titien|Véronèse
La Mort de Marat|Marat|2|Danton|Robespierre|Voltaire|Quel révolutionnaire est représenté sur ce tableau ?
American Gothic|Grant Wood|3|Edward Hopper|Norman Rockwell|Andrew Wyeth
Les Noces de Cana (Véronèse)|Véronèse|3|Titien|Le Tintoret|Raphaël
Les Nymphéas|Claude Monet|1|Auguste Renoir|Vincent van Gogh|Georges Seurat
Le Rêve (Rousseau)|Le Douanier Rousseau|3|Paul Gauguin|Henri Matisse|Marc Chagall
L'Astronome (Vermeer)|Johannes Vermeer|3|Rembrandt|Hans Holbein|Quentin Metsys
`;

// Articles sans image principale libre : le fichier de Commons à prendre.
const FICHIERS = {
  'Christ Rédempteur': 'Christ the Redeemer - Cristo Redentor.jpg',
  'Viaduc de Millau': 'Creissels et Viaduct de Millau.jpg',
  'Les Nymphéas': 'Claude Monet - Water Lilies - 1906, Ryerson.jpg',
  'Tours Petronas': 'Petronas Panorama II.jpg',
  Alhambra: 'Dawn Charles V Palace Alhambra Granada Andalusia Spain.jpg',
  'La Nuit étoilée': 'Van Gogh - Starry Night - Google Art Project.jpg',
  'Bal du moulin de la Galette': 'Pierre-Auguste Renoir, Le Moulin de la Galette.jpg',
  'La Laitière (Vermeer)': 'Johannes Vermeer - Het melkmeisje - Google Art Project.jpg',
  "L'Angélus (Millet)": 'JEAN-FRANÇOIS MILLET - El Ángelus (Museo de Orsay, 1857-1859. Óleo sobre lienzo, 55.5 x 66 cm).jpg',
  'American Gothic': 'Grant Wood - American Gothic - Google Art Project.jpg',
};

const chemin = (relatif) => fileURLToPath(new URL(`../${relatif}`, import.meta.url));
const lignesDe = (table) => table.trim().split('\n').map((ligne) => ligne.split('|'));
const attendre = (ms) => new Promise((fini) => { setTimeout(fini, ms); });

function cle(texte) {
  return texte.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase()
    .replace(/œ/g, 'oe').replace(/\(.*?\)/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
}

function question(id, texte, bonne, difficulte, fausses, image) {
  return {
    id: `qi-${id}`, texte, reponses: [bonne, ...fausses], bonneReponse: 0,
    categorie: 'images', difficulte: Number(difficulte), image,
  };
}

// ---------- Drapeaux ----------

async function drapeaux() {
  mkdirSync(chemin('public/images-quiz/drapeaux'), { recursive: true });
  const liste = [];
  for (const [code, nom, niveau, ...fausses] of lignesDe(DRAPEAUX)) {
    const fichier = `images-quiz/drapeaux/${code}.svg`;
    if (!existsSync(chemin(`public/${fichier}`))) {
      const reponse = await fetch(`${DRAPEAUX_URL}${code}.svg`, { headers: ENTETES });
      if (!reponse.ok) { console.error(`drapeau introuvable : ${nom}`); continue; }
      writeFileSync(chemin(`public/${fichier}`), await reponse.text());
    }
    liste.push(question(`drapeau-${code}`, 'À quel pays appartient ce drapeau ?', nom, niveau, fausses, {
      genre: 'drapeau', adresse: `/${fichier}`, credit: 'flag-icons (MIT)',
    }));
  }
  return liste;
}

// ---------- Silhouettes ----------

const TAILLE = 1000;
const MARGE = 40;

// Aire d'un anneau, en degrés carrés corrigés de la latitude : écarte les îles trop petites ou trop loin.
function aire(anneau) {
  let somme = 0;
  for (let i = 1; i < anneau.length; i++) {
    somme += anneau[i - 1][0] * anneau[i][1] - anneau[i][0] * anneau[i - 1][1];
  }
  return Math.abs(somme / 2) * Math.cos((anneau[0][1] * Math.PI) / 180);
}

function centre(anneau) {
  const somme = anneau.reduce(([x, y], [lng, lat]) => [x + lng, y + lat], [0, 0]);
  return somme.map((valeur) => valeur / anneau.length);
}

// Le pays principal seulement : ni outre-mer, ni îles lointaines, qui le rendraient minuscule.
function anneauxUtiles(geometrie) {
  const polygones = geometrie.type === 'Polygon' ? [geometrie.coordinates] : geometrie.coordinates;
  // La Russie passe l'antiméridien : ses longitudes négatives repassent à droite de la carte.
  const anneaux = polygones.map(([exterieur]) => exterieur);
  const passe = anneaux.some((a) => a.some(([lng]) => lng > 170)) && anneaux.some((a) => a.some(([lng]) => lng < -170));
  const majoritePositive = passe && centre(anneaux.reduce((a, b) => (aire(a) > aire(b) ? a : b)))[0] > 0;
  const recales = anneaux.map((a) => (majoritePositive ? a.map(([lng, lat]) => [lng < 0 ? lng + 360 : lng, lat]) : a));
  const principal = recales.reduce((a, b) => (aire(a) > aire(b) ? a : b));
  const [cx, cy] = centre(principal);
  const etendue = Math.max(4, Math.sqrt(aire(principal)) * 1.3);
  return recales.filter((a) => {
    const [x, y] = centre(a);
    const distance = Math.hypot((x - cx) * Math.cos((cy * Math.PI) / 180), y - cy);
    // Une grande île du même ensemble (Hokkaido, Sumatra) compte, même un peu loin ; pas le Svalbard.
    const grandeIle = aire(a) > aire(principal) * 0.08 && distance < 30 && y < 75;
    return a === principal || grandeIle || (aire(a) > aire(principal) * 0.0008 && distance < etendue);
  });
}

function silhouette(geometrie) {
  const anneaux = anneauxUtiles(geometrie);
  // Mercator : les formes auxquelles tout le monde est habitué.
  const projeter = ([lng, lat]) => [
    (lng * Math.PI) / 180, -Math.log(Math.tan(Math.PI / 4 + (Math.min(lat, 82) * Math.PI) / 360)),
  ];
  const projetes = anneaux.map((anneau) => anneau.map(projeter));
  const xs = projetes.flat().map(([x]) => x);
  const ys = projetes.flat().map(([, y]) => y);
  const [x0, x1, y0, y1] = [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)];
  const echelle = (TAILLE - 2 * MARGE) / Math.max(x1 - x0, y1 - y0);
  const largeur = Math.round((x1 - x0) * echelle + 2 * MARGE);
  const hauteur = Math.round((y1 - y0) * echelle + 2 * MARGE);
  const point = ([x, y]) => `${Math.round((x - x0) * echelle + MARGE)} ${Math.round((y - y0) * echelle + MARGE)}`;
  const tracer = (anneau) => {
    const points = anneau.map(point).filter((p, i, tous) => p !== tous[i - 1]);
    return `M${points.join('L')}Z`;
  };
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${largeur} ${hauteur}"><path d="${projetes.map(tracer).join('')}" fill="#2B2D6E" stroke="#2B2D6E" stroke-width="3" stroke-linejoin="round"/></svg>\n`;
}

async function silhouettes() {
  mkdirSync(chemin('public/images-quiz/pays'), { recursive: true });
  const lignes = lignesDe(PAYS);
  const manque = lignes.some(([code]) => !existsSync(chemin(`public/images-quiz/pays/${code.toLowerCase()}.svg`)));
  const carte = manque ? await (await fetch(PAYS_URL, { headers: ENTETES })).json() : null;
  const liste = [];
  for (const [code, nom, niveau, ...fausses] of lignes) {
    const fichier = `images-quiz/pays/${code.toLowerCase()}.svg`;
    if (!existsSync(chemin(`public/${fichier}`))) {
      const pays = carte.features.find(({ properties }) => properties.ADM0_A3 === code);
      if (!pays) { console.error(`pays introuvable : ${nom}`); continue; }
      writeFileSync(chemin(`public/${fichier}`), silhouette(pays.geometry));
    }
    liste.push(question(`pays-${code.toLowerCase()}`, 'Quel pays a cette silhouette ?', nom, niveau, fausses, {
      genre: 'silhouette', adresse: `/${fichier}`, credit: 'Natural Earth',
    }));
  }
  return liste;
}

// ---------- Monuments et tableaux ----------

const sansBalises = (texte) => (texte ?? '').replace(/<[^>]*>/g, '').replace(/&amp;/g, '&').replace(/\s+/g, ' ').trim();

async function interroger(parametres) {
  const adresse = new URL(API);
  adresse.search = new URLSearchParams({ action: 'query', format: 'json', formatversion: '2', redirects: '1', ...parametres });
  for (let essai = 0; essai < 5; essai++) {
    const reponse = await fetch(adresse, { headers: ENTETES });
    if (reponse.ok) return (await reponse.json()).query;
    await attendre(5000);
  }
  throw new Error('Wikipédia ne répond pas');
}

// { titre: { adresse, credit } }, par paquets de 40 titres.
async function photosDe(titres) {
  const photos = {};
  for (let i = 0; i < titres.length; i += 40) {
    const paquet = titres.slice(i, i + 40);
    const { pages, redirects = [], normalized = [] } = await interroger({
      prop: 'pageimages', piprop: 'name', pilicense: 'free', pilimit: '50', titles: paquet.join('|'),
    });
    const suite = Object.fromEntries([...normalized, ...redirects].map(({ from, to }) => [from, to]));
    const fichiers = {};
    for (const titre of paquet) {
      let final = titre;
      while (suite[final]) final = suite[final];
      const image = pages.find((page) => page.title === final)?.pageimage;
      const nom = FICHIERS[titre] ?? image;
      if (nom) fichiers[titre] = `Fichier:${nom.replaceAll('_', ' ')}`;
    }
    const infos = await interroger({
      prop: 'imageinfo', iiprop: 'url|extmetadata', iiurlwidth: String(LARGEUR_PHOTO), titles: Object.values(fichiers).join('|'),
    });
    for (const [titre, fichier] of Object.entries(fichiers)) {
      const nom = infos.normalized?.find(({ from }) => from === fichier)?.to ?? fichier;
      const info = infos.pages.find((page) => page.title === nom)?.imageinfo?.[0];
      if (!info || !info.url.includes('/commons/')) continue;
      const { Artist, LicenseShortName } = info.extmetadata;
      const auteur = sansBalises(Artist?.value).slice(0, 40) || 'auteur inconnu';
      photos[titre] = {
        adresse: (info.thumburl ?? info.url).split('?')[0], credit: `${auteur}, ${sansBalises(LicenseShortName?.value) || 'Commons'}`,
      };
    }
    await attendre(1500);
  }
  return photos;
}

async function photographies(table, genre, texteParDefaut, anciennes) {
  const lignes = lignesDe(table);
  const idDe = (titre) => `${genre}-${cle(titre)}`;
  const connues = Object.fromEntries(anciennes.map(({ id, image }) => [id, image]));
  const manquants = lignes.map(([titre]) => titre).filter((titre) => !connues[`qi-${idDe(titre)}`]);
  const photos = manquants.length ? await photosDe(manquants) : {};
  const liste = [];
  for (const [titre, bonne, niveau, a, b, c, texte = texteParDefaut] of lignes) {
    const image = connues[`qi-${idDe(titre)}`] ?? (photos[titre] && { genre, ...photos[titre] });
    if (!image) { console.error(`pas d'image libre : ${titre}`); continue; }
    liste.push(question(idDe(titre), texte, bonne, niveau, [a, b, c], image));
  }
  return liste;
}

const FICHIER = chemin('data/questions-images.json');
const anciennes = existsSync(FICHIER) ? JSON.parse(readFileSync(FICHIER, 'utf8')) : [];
const questions = [
  ...await drapeaux(),
  ...await silhouettes(),
  ...await photographies(MONUMENTS, 'monument', 'Quel est ce monument ?', anciennes),
  ...await photographies(TABLEAUX, 'tableau', 'Qui a peint ce tableau ?', anciennes),
];
writeFileSync(FICHIER, `[\n${questions.map((q) => `  ${JSON.stringify(q)}`).join(',\n')}\n]\n`);
console.log(`${questions.length} questions en images`);
