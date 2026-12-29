// Répétition générale du téléphone (/joueur?demo) : tous les écrans des jeux, sans salle.
// Les états viennent des robots (scripts/construire-demo.js). Les appuis ne partent nulle part.

let ecransTelephone = {};

function lancerDemoTelephone() {
  socket.disconnect();
  bandeau.remove();
  const choix = document.createElement('select');
  choix.className = 'choix-demo';
  choix.addEventListener('change', () => montrerEcranTelephone(choix.value));
  document.body.append(choix);
  fetch('/commun/demo-etats.json').then((reponse) => reponse.json()).then(({ joueur }) => {
    ecransTelephone = joueur;
    choix.append(...Object.keys(joueur).map((cle) => new Option(cle, cle)));
    montrerEcranTelephone(new URLSearchParams(location.search).get('demo') || choix.value);
  });
}

function montrerEcranTelephone(cle) {
  const vue = structuredClone(ecransTelephone[cle]);
  if (vue) for (const recevoir of socket.listeners('joueur:etat')) recevoir(vue);
}

// Dans la console : await controlerTelephone(). Liste les écrans plus larges que le téléphone,
// et ceux où un bouton est coupé sur le côté.
async function controlerTelephone(filtre = '') {
  const problemes = [];
  for (const cle of Object.keys(ecransTelephone).filter((nom) => nom.startsWith(filtre))) {
    try {
      montrerEcranTelephone(cle);
    } catch (erreur) {
      problemes.push(`${cle} : ERREUR ${erreur.message}`);
      continue;
    }
    await new Promise((resolve) => setTimeout(resolve, 40));
    const largeur = document.documentElement.clientWidth;
    const ecran = document.querySelector('main:not([hidden])');
    if (!ecran) problemes.push(`${cle} : aucun écran`);
    if (document.documentElement.scrollWidth > largeur + 1) problemes.push(`${cle} : plus large que l'écran (${document.documentElement.scrollWidth})`);
    const hauteur = document.documentElement.scrollHeight - document.documentElement.clientHeight;
    if (hauteur > 4) problemes.push(`${cle} : dépasse de ${hauteur} px en hauteur`);
  }
  return problemes;
}

if (new URLSearchParams(location.search).has('demo')) lancerDemoTelephone();
