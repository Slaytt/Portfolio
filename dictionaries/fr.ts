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
      accueil: { nom: "Accueil", texte: "Écrire, ou juste dire bonjour" },
      langage: { nom: "Langage", texte: "Biais de genre dans les dialogues de films, Koda" },
      bioacoustique: { nom: "Bioacoustique", texte: "Clics de dauphins, détecteur NBHF, OceanKit" },
    },
  },
  contact: {
    titre: "Un projet ?",
    titreFin: "Parlons-en.",
    bio: "Étudiant en maths et informatique à Aix-Marseille. Je m’intéresse aux sons de la mer et à ceux du langage, et j’aime comprendre comment les outils marchent.",
    texte: "Un stage, une collaboration, une question sur un de mes projets : écrivez-moi.",
  },
};

// Même forme que le français, mais n'importe quel texte (pas les chaînes exactes).
type Widen<T> = T extends string ? string : { [K in keyof T]: Widen<T[K]> };

export type Dictionary = Widen<typeof fr>;

export default fr satisfies Dictionary;
