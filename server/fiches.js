// La vignette de chaque jeu sur le téléphone de l'hôte : image, durée habituelle en minutes
// (options de départ, 5 joueurs environ) et humeur du jeu. Un nouveau mode y ajoute sa ligne.

export const HUMEURS = ['Culture', 'Vitesse', 'Bluff', 'Rire', 'Dessin et mots', 'Musique et images'];

const fiche = (emoji, minutes, humeur) => ({ emoji, minutes, humeur: HUMEURS[humeur] });

export const FICHES = {
  quiz: fiche('🧠', 6, 0),
  estimation: fiche('📏', 6, 0),
  geoquiz: fiche('🗺️', 5, 0),
  'qui-suis-je': fiche('🕵️', 10, 0),
  'dans-l-ordre': fiche('🔢', 6, 0),
  'wiki-course': fiche('🔗', 12, 0),
  rafale: fiche('⚡', 5, 1),
  'suite-infernale': fiche('🚦', 5, 1),
  'plus-ou-moins': fiche('⚖️', 4, 1),
  'vrai-faux': fiche('✅', 4, 1),
  'le-compte-est-bon': fiche('🧮', 6, 1),
  'mot-le-plus-long': fiche('🔤', 6, 1),
  'petit-bac': fiche('📝', 10, 1),
  bluff: fiche('🎭', 10, 2),
  undercover: fiche('🥸', 10, 2),
  menteur: fiche('🎲', 10, 2),
  'deux-verites': fiche('🤥', 8, 2),
  'defi-encheres': fiche('🔨', 8, 2),
  'qui-de-nous': fiche('🫵', 6, 3),
  'meme-reponse': fiche('👯', 6, 3),
  sondage: fiche('📊', 7, 3),
  legende: fiche('😂', 10, 3),
  'village-endormi': fiche('🐺', 15, 2),
  rebus: fiche('🧩', 7, 3),
  chapeau: fiche('🎩', 15, 3),
  dessin: fiche('🎨', 12, 4),
  'telephone-dessine': fiche('📞', 12, 4),
  'mot-interdit': fiche('🙊', 10, 4),
  'blind-test': fiche('🎵', 8, 5),
  nuancier: fiche('🌈', 6, 5),
  'cherche-trouve': fiche('🔍', 6, 5),
};
