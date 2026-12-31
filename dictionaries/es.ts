import type { Dictionary } from "./fr";

const es: Dictionary = {
  meta: {
    description:
      "El museo imaginario de Téo Ranzi: bioacústica, lenguaje, computación, máquinas antiguas y fotografía.",
  },
  header: {
    portfolio: "portafolio",
    nav: "Navegación principal",
    languages: "Idioma",
    salles: "Salas",
    contact: "Contacto",
  },
  musee: {
    titre: { avant: "Museo", italique: "imaginario", apres: "" },
    intro:
      "Sonidos, imágenes, problemas de matemáticas y máquinas antiguas. Cada espacio abierto es una sala.",
    canvas: "El museo imaginario en 3D, visto en corte. La lista de sus salas viene justo después.",
    liste: "Salas del museo",
    revoir: "Repetir la llegada",
    aligner: "Volver a colocar",
    retour: "Volver al museo",
    entrer: "Entrar en la sala",
    heure: "Hora del museo",
    salles: {
      expo: { nom: "Sudamérica", texte: "Exposición temporal, fotografías" },
      calcul: { nom: "Computación", texte: "Cook-Levin y la NP-completitud" },
      atelier: { nom: "Taller", texte: "Lo que el procesamiento de señales ve en una foto" },
      machines: { nom: "Máquinas antiguas", texte: "Retroinformática y consolas antiguas" },
      reserves: { nom: "Depósito", texte: "Proyectos inacabados o abandonados" },
      accueil: { nom: "Recepción", texte: "Escribirme, o solo saludar" },
      langage: { nom: "Lenguaje", texte: "Sesgo de género en los diálogos de cine, Koda" },
      bioacoustique: { nom: "Bioacústica", texte: "Clics de delfines, detector NBHF, OceanKit" },
    },
  },
  contact: {
    titre: "¿Un proyecto?",
    titreFin: "Hablemos.",
    bio: "Estudiante de matemáticas e informática en Aix-Marsella. Me interesan los sonidos del mar y los del lenguaje, y me gusta entender cómo funcionan las herramientas.",
    texte: "Unas prácticas, una colaboración, una pregunta sobre alguno de mis proyectos: escríbeme.",
  },
};

export default es;
