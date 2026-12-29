// De faux joueurs dans une vraie salle, pour essayer un jeu tout seul : ils rejoignent la salle
// affichée par la TV, se déclarent prêts et répondent au hasard. L'hôte reste le premier arrivé :
// rejoins la salle avec ton téléphone avant de les lancer.
//   node scripts/robots-en-ligne.js <CODE> [nombre de robots] [adresse du serveur]

import { robots } from './robots.js';

const [code, nombre = 3, adresse = 'http://localhost:3000'] = process.argv.slice(2);
if (!code) {
  console.log('Usage : node scripts/robots-en-ligne.js <CODE> [nombre] [adresse]');
  process.exit(1);
}
const PSEUDOS = ['Robi', 'Bipbip', 'Zigzag', 'Boulon', 'Turbo', 'Pixel', 'Gizmo', 'Vis', 'Chrome'];

function connecter(pseudo) {
  const ws = new WebSocket(`${adresse.replace(/^http/, 'ws')}/socket.io/?EIO=4&transport=websocket`);
  const emettre = (nom, donnees) => ws.send(`42${JSON.stringify([nom, donnees])}`);
  let minuteur = null;
  let derniereVue = null;

  // Une réponse après un petit temps de réflexion, puis de nouveau tant que l'écran le permet.
  function jouer() {
    if (!derniereVue || derniereVue.pause) return;
    const vue = derniereVue;
    if (vue.ecran === 'avant_jeu' && !vue.pret && vue.annonce.etape === 'explication') emettre('joueur:pret');
    const contenu = robots[vue.mode]?.[vue.ecran]?.(vue, null);
    if (contenu?.direct) emettre('direct', contenu.direct);
    else if (contenu !== undefined) emettre('joueur:repondre', contenu);
  }

  ws.addEventListener('message', ({ data }) => {
    if (data.startsWith('0')) ws.send('40');
    else if (data.startsWith('40')) emettre('joueur:rejoindre', { code, pseudo });
    else if (data === '2') ws.send('3');
    else if (data.startsWith('42')) {
      const [nom, contenu] = JSON.parse(data.slice(2));
      if (nom === 'erreur') console.log(`${pseudo} : ${contenu.message}`);
      if (nom === 'joueur:etat') derniereVue = contenu;
    }
  });
  ws.addEventListener('close', () => clearInterval(minuteur));
  minuteur = setInterval(jouer, 1500 + Math.random() * 2500);
}

for (const pseudo of PSEUDOS.slice(0, Number(nombre))) connecter(pseudo);
console.log(`${nombre} robots en route vers la salle ${code.toUpperCase()}. Ctrl+C pour les arrêter.`);
