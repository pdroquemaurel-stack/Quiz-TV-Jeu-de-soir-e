// Les cartes du Village endormi : ce qui est jouable, et ce que le serveur propose.
import { readFileSync } from 'node:fs';

let cartes = null;

// [{ id, nom, camp, regle }], dans l'ordre d'affichage. Lues au premier besoin.
export function lireCartes() {
  cartes ??= JSON.parse(readFileSync(new URL('../../data/village-endormi.json', import.meta.url), 'utf8')).roles;
  return cartes;
}

export const carteDe = (role) => lireCartes().find((carte) => carte.id === role);

// Une seule carte de chaque rôle à pouvoir. Au plus dix joueurs dans une salle.
const MAXIMUM = { villageois: 9, loup: 4 };
export const maximumDe = (role) => MAXIMUM[role] ?? 1;

export const totalDe = (composition) => Object.values(composition).reduce((total, nombre) => total + nombre, 0);

const VIDE = { villageois: 0, loup: 0, voyante: 0, sorciere: 0, chasseur: 0, garde: 0, bouffon: 0 };

// Les rôles à pouvoir arrivent peu à peu ; les villageois complètent.
export function proposerComposition(joueurs) {
  const cartesChoisies = { ...VIDE, loup: 1 };
  if (joueurs >= 6) cartesChoisies.loup = 2;
  if (joueurs >= 10) cartesChoisies.loup = 3;
  const seuils = { voyante: 4, chasseur: 5, sorciere: 6, garde: 8, bouffon: 9 };
  for (const [role, seuil] of Object.entries(seuils)) cartesChoisies[role] = joueurs >= seuil ? 1 : 0;
  cartesChoisies.villageois = Math.max(0, joueurs - totalDe(cartesChoisies));
  return cartesChoisies;
}

// Le format reçu d'un téléphone : un nombre entier par rôle, dans les limites. Sinon null.
export function lireComposition(recue) {
  if (typeof recue !== 'object' || recue === null || Object.keys(recue).length !== lireCartes().length) return null;
  const propre = {};
  for (const { id } of lireCartes()) {
    const nombre = recue[id];
    if (!Number.isInteger(nombre) || nombre < 0 || nombre > maximumDe(id)) return null;
    propre[id] = nombre;
  }
  return propre;
}

const pluriel = (nombre, mot) => `${nombre} ${mot}${nombre > 1 ? 's' : ''}`;

// Pourquoi cette composition ne se joue pas à ce nombre de joueurs, ou null si elle va bien.
export function raisonDuRefus(composition, joueurs) {
  const total = totalDe(composition);
  if (total !== joueurs) return `${pluriel(total, 'carte')} pour ${pluriel(joueurs, 'joueur')}.`;
  if (composition.loup === 0) return 'Sans loup, le village dort très bien. Trop bien.';
  // Après la première nuit, il doit rester plus de villageois que de loups.
  if (joueurs >= 4 && composition.loup * 2 >= joueurs - 1) return 'Trop de loups : la partie finirait dès la première nuit.';
  return null;
}
