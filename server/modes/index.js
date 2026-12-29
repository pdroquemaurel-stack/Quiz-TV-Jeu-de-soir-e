// Registre des modes de jeu : salles.js et index.js ne passent que par lui.
import * as blindTest from './blind-test.js';
import * as chapeau from './chapeau.js';
import * as chercheTrouve from './cherche-trouve.js';
import * as bluff from './bluff.js';
import * as defiEncheres from './defi-encheres.js';
import * as dessin from './dessin.js';
import * as estimation from './estimation.js';
import * as geoquiz from './geoquiz.js';
import * as leCompteEstBon from './le-compte-est-bon.js';
import * as legende from './legende.js';
import * as memeReponse from './meme-reponse.js';
import * as motLePlusLong from './mot-le-plus-long.js';
import * as nuancier from './nuancier.js';
import * as petitBac from './petit-bac.js';
import * as quiDeNous from './qui-de-nous.js';
import * as quiSuisJe from './qui-suis-je.js';
import * as quiz from './quiz.js';
import * as undercover from './undercover.js';
import * as wikiCourse from './wiki-course.js';
import * as telephoneDessine from './telephone-dessine.js';
import * as menteur from './menteur.js';
import * as villageEndormi from './village-endormi.js';
import * as vraiFaux from './vrai-faux.js';
import * as sondage from './sondage.js';
import * as dansLOrdre from './dans-l-ordre.js';
import * as deuxVerites from './deux-verites.js';
import * as motInterdit from './mot-interdit.js';
import * as rafale from './rafale.js';
import * as rebus from './rebus.js';
import * as plusOuMoins from './plus-ou-moins.js';
import * as suiteInfernale from './suite-infernale.js';

export const modes = {
  quiz, estimation, 'qui-de-nous': quiDeNous, undercover, 'meme-reponse': memeReponse, bluff, legende, 'blind-test': blindTest, geoquiz,
  'mot-le-plus-long': motLePlusLong, 'le-compte-est-bon': leCompteEstBon, 'petit-bac': petitBac, nuancier, 'defi-encheres': defiEncheres,
  'qui-suis-je': quiSuisJe, 'wiki-course': wikiCourse, chapeau, 'cherche-trouve': chercheTrouve, dessin, 'telephone-dessine': telephoneDessine, menteur, 'vrai-faux': vraiFaux, sondage, 'dans-l-ordre': dansLOrdre, 'deux-verites': deuxVerites, 'mot-interdit': motInterdit, rafale,
  'suite-infernale': suiteInfernale, 'plus-ou-moins': plusOuMoins, rebus,
  'village-endormi': villageEndormi,
};

// Modes prévus mais pas encore codés : affichés grisés (« Bientôt »), jamais choisis.
// Quand un mode est codé, il quitte cette liste pour entrer dans le registre.
export const modesAVenir = [];
