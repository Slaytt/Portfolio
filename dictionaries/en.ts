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
      accueil: { nom: "Front desk", texte: "Who I am, and how to reach me" },
      langage: { nom: "Language", texte: "Gender bias in film dialogue, Koda" },
      bioacoustique: { nom: "Bioacoustics", texte: "Dolphin clicks, NBHF detector, OceanKit" },
    },
  },
  presentation: {
    titre: "Hello,",
    titreFin: "I’m Téo.",
    bio:
      "I’m a maths and computer science student in Aix-Marseille, interested in signal processing and multimodal AI, especially for studying marine mammals. I also like the interpretability of AI models: opening the black box and trying to understand how it all works.",
    travaux:
      "I enjoy science that crosses disciplines: using what I learn in maths and computer science to build tools for other fields, such as language processing.",
    reste:
      "I speak fluent French, English and Spanish, with Portuguese coming soon. I dream of continuing to travel the world, taking photographs and doing scientific research.",
    cartel: "Maths and computer science student",
    portrait: "Portrait of Téo Ranzi",
  },
  expo: {
    titre: "South America,",
    titreFin: "thirteen pictures",
    texte: "Photographs taken from July to November 2026 with a Fujifilm X-T30 III.",
    agrandir: "Enlarge",
    fermer: "Close",
    precedente: "Previous photo",
    suivante: "Next photo",
    // La barre de recherche, au-dessus des photos.
    recherche: {
      titre: "Search with your own words",
      texte: "An AI model compares your sentence with the images themselves, with no keywords or tags. It is Google’s SigLIP 2, which I fine-tuned on about a thousand of my travel photos. Here it picks from 200 of them, and always shows the closest ones, even when nothing matches.",
      champ: "a horse in a street…",
      chercher: "Search",
      essayer: "Try:",
      attente: "Searching… The first search can take a moment.",
      erreur: "Free search is not responding. The examples still work.",
      resultats: "Closest to",
      resultat: "Result",
      effacer: "Clear",
    },
    photos: {
      p0332: { lieu: "Salta, Argentina, during the 2026 World Cup", description: "A crowd waving Argentine flags in a park, against the light" },
      p0413: { lieu: "Purmamarca, Argentina", description: "A cactus at the foot of a red rock face, under a deep blue sky" },
      p0428: { lieu: "Purmamarca, Argentina", description: "An orange ridge in front of a green and ochre mountain" },
      p0888: { lieu: "Iquique, Chile", description: "A pavilion and coloured panels on a beach, with buildings and mountains behind" },
      p0903: { lieu: "Iquique, Chile", description: "A pelican perched on a yellow crane, another on the quay" },
      p0952: { lieu: "Iquique, Chile", description: "Fishing boats in front of a city at the foot of desert mountains" },
      p1243: { lieu: "Arequipa, Peru", description: "A tall pale stone cliff with a coat of arms carved into it" },
      p1488: { lieu: "Lake Titicaca", description: "A boat ladder and a red and white pennant against a blue sky" },
      p1678: { lieu: "Maras salt ponds, Peru", description: "Salt ponds and a mountain seen through a stone arch" },
      p1689: { lieu: "Maras salt ponds, Peru", description: "Three people sitting at the edge of the salt ponds" },
      p1914: { lieu: "Tipón, Cusco, Peru", description: "Stone terraces at the foot of a hill, under the clouds" },
      p2393: { lieu: "Glacier near La Paz, Bolivia", description: "Portrait of a woman with black hair in front of snowy mountains" },
      p2717: { lieu: "Buenos Aires, Argentina", description: "A crossroads between two old buildings, cars blurred by speed" },
    },
  },
  contact: {
    titre: "Got a project?",
    titreFin: "Let’s talk.",
    texte: "An internship, a collaboration, a question about one of my projects: drop me a line.",
  },
};

export default en;
