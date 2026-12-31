import type { Dictionary } from "./fr";

const en: Dictionary = {
  meta: {
    description:
      "Téo Ranzi’s imaginary museum: bioacoustics, language, computation, old machines and photography.",
  },
  header: {
    portfolio: "portfolio",
    nav: "Main navigation",
    languages: "Language",
    salles: "Rooms",
    contact: "Contact",
  },
  musee: {
    titre: { avant: "", italique: "Imaginary", apres: "museum" },
    intro: "Sounds, pictures, maths problems and old machines. Every open space is a room.",
    canvas: "The imaginary museum in 3D, seen in cutaway. The list of its rooms comes right after.",
    liste: "Museum rooms",
    revoir: "Replay the arrival",
    aligner: "Put it back",
    retour: "Back to the museum",
    entrer: "Enter the room",
    heure: "Time at the museum",
    salles: {
      expo: { nom: "South America", texte: "Temporary exhibition, photographs" },
      calcul: { nom: "Computation", texte: "Cook–Levin and NP-completeness" },
      atelier: { nom: "Studio", texte: "What signal processing sees in a photo" },
      machines: { nom: "Old machines", texte: "Retro computing and vintage consoles" },
      reserves: { nom: "Storeroom", texte: "Unfinished or abandoned projects" },
      accueil: { nom: "Front desk", texte: "Write to me, or just say hello" },
      langage: { nom: "Language", texte: "Gender bias in film dialogue, Koda" },
      bioacoustique: { nom: "Bioacoustics", texte: "Dolphin clicks, NBHF detector, OceanKit" },
    },
  },
  contact: {
    titre: "Got a project?",
    titreFin: "Let’s talk.",
    bio: "Maths and computer science student in Aix-Marseille. I’m drawn to the sounds of the sea and the sounds of language, and I like understanding how tools actually work.",
    texte: "An internship, a collaboration, a question about one of my projects: drop me a line.",
  },
};

export default en;
