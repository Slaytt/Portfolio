/*
 * Tous les textes du site, en français. C'est la langue de référence :
 * son type (`Dictionary`) est imposé à en.ts et es.ts, donc TypeScript
 * signale toute traduction manquante.
 *
 * Que des chaînes : ces textes passent aussi aux composants client (le
 * musée), qui ne peuvent recevoir que des données sérialisables.
 */

const fr = {
  meta: {
    description:
      "Le musée imaginaire de Téo Ranzi : bioacoustique, langage, calcul, vieilles machines et photographie.",
  },
  header: {
    portfolio: "portfolio",
    nav: "Navigation principale",
    languages: "Langue",
    salles: "Salles",
    contact: "Contact",
  },
  musee: {
    // Une ligne chacun ; seul `italique` est en italique. "" pour rien.
    titre: { avant: "Musée", italique: "imaginaire", apres: "" },
    intro:
      "Des sons, des images, des problèmes de maths et de vieilles machines. Chaque pièce ouverte est une salle.",
    canvas: "Le musée imaginaire en 3D, vu en coupe. La liste de ses salles est juste après.",
    liste: "Salles du musée",
    revoir: "Revoir l’arrivée",
    aligner: "Remettre en place",
    retour: "Retour au musée",
    entrer: "Entrer dans la salle",
    heure: "Heure du musée",
    // Les clés sont les identifiants des salles dans components/musee/plan.ts.
    salles: {
      expo: { nom: "Amérique du Sud", texte: "Exposition temporaire, photographies" },
      calcul: { nom: "Calcul", texte: "Cook-Levin et la NP-complétude" },
      atelier: { nom: "Atelier", texte: "Ce que le traitement du signal voit dans une photo" },
      machines: { nom: "Machines anciennes", texte: "Rétro-computing et vieilles consoles" },
      reserves: { nom: "Réserves", texte: "Projets inachevés ou abandonnés" },
      accueil: { nom: "Accueil", texte: "Qui je suis, et comment m’écrire" },
      langage: { nom: "Langage", texte: "Biais de genre dans les dialogues de films, Koda" },
      bioacoustique: { nom: "Bioacoustique", texte: "Clics de dauphins, détecteur NBHF, OceanKit" },
    },
  },
  // La salle Accueil, sous le musée.
  presentation: {
    titre: "Bonjour,",
    titreFin: "moi c’est Téo.",
    bio:
      "Étudiant en maths et informatique à Aix-Marseille, je m’intéresse au traitement du signal et à l’IA multimodale, en particulier pour étudier les mammifères marins. J’aime aussi l’interprétabilité des modèles d’IA : ouvrir la boîte noire et essayer de comprendre comment tout fonctionne.",
    travaux:
      "J’aime la science transversale : me servir de ce que j’apprends en maths et en info pour développer des outils utiles à d’autres domaines, comme le traitement des langues.",
    reste:
      "Je parle couramment français, anglais et espagnol, et bientôt portugais. Je rêve de continuer à voyager dans le monde, pour faire de la photo et de la recherche scientifique.",
    cartel: "Étudiant en maths et informatique",
    portrait: "Portrait de Téo Ranzi",
  },
  // La salle Amérique du Sud. `lieu` s'affiche sous la photo ("" : rien) ; `description` est lue par les lecteurs d'écran.
  expo: {
    titre: "Amérique du Sud,",
    titreFin: "treize images",
    texte: "Photographies prises de juillet à novembre 2026, au Fujifilm X-T30 III.",
    agrandir: "Agrandir",
    fermer: "Fermer",
    precedente: "Photo précédente",
    suivante: "Photo suivante",
    // La barre de recherche, au-dessus des photos.
    recherche: {
      titre: "Cherchez avec vos mots",
      texte: "Un modèle d’IA compare votre phrase aux images elles-mêmes, sans mots-clés ni étiquettes. C’est SigLIP 2, de Google, que j’ai ajusté sur un millier de mes photos de voyage. Il choisit ici parmi 200 d’entre elles, et montre toujours les plus proches, même quand rien ne correspond.",
      champ: "un cheval dans une rue…",
      chercher: "Chercher",
      essayer: "Essayez :",
      attente: "Je cherche… La première recherche peut prendre un moment.",
      erreur: "La recherche libre ne répond pas. Les exemples marchent toujours.",
      resultats: "Les plus proches de",
      resultat: "Résultat",
      effacer: "Effacer",
    },
    photos: {
      p0332: { lieu: "Salta, Argentine, pendant la Coupe du monde 2026", description: "Une foule agite des drapeaux argentins dans un parc, à contre-jour" },
      p0413: { lieu: "Purmamarca, Argentine", description: "Un cactus au pied d’une paroi de roche rouge, sous un ciel bleu nuit" },
      p0428: { lieu: "Purmamarca, Argentine", description: "Une crête orange devant une montagne verte et ocre" },
      p0888: { lieu: "Iquique, Chili", description: "Un kiosque et des panneaux de couleur sur une plage, devant des immeubles et des montagnes" },
      p0903: { lieu: "Iquique, Chili", description: "Un pélican perché sur une grue jaune, un autre sur le quai" },
      p0952: { lieu: "Iquique, Chili", description: "Des barques de pêche devant une ville au pied de montagnes désertiques" },
      p1243: { lieu: "Arequipa, Pérou", description: "Une haute falaise de pierre claire où est sculpté un blason" },
      p1488: { lieu: "Lac Titicaca", description: "L’échelle d’un bateau et un fanion rouge et blanc sur un ciel bleu" },
      p1678: { lieu: "Salines de Maras, Pérou", description: "Des bassins de sel et une montagne, vus à travers une arche de pierre" },
      p1689: { lieu: "Salines de Maras, Pérou", description: "Trois personnes assises au bord des bassins de sel" },
      p1914: { lieu: "Tipón, Cusco, Pérou", description: "Des terrasses de pierre au pied d’une colline, sous les nuages" },
      p2393: { lieu: "Glacier près de La Paz, Bolivie", description: "Portrait d’une femme aux cheveux noirs devant des montagnes enneigées" },
      p2717: { lieu: "Buenos Aires, Argentine", description: "Un carrefour entre deux immeubles anciens, des voitures floues de vitesse" },
    },
  },
  contact: {
    titre: "Un projet ?",
    titreFin: "Parlons-en.",
    texte: "Un stage, une collaboration, une question sur un de mes projets : écrivez-moi.",
  },
};

// Même forme que le français, mais n'importe quel texte (pas les chaînes exactes).
type Widen<T> = T extends string ? string : { [K in keyof T]: Widen<T[K]> };

export type Dictionary = Widen<typeof fr>;

export default fr satisfies Dictionary;
