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
      accueil: { nom: "Recepción", texte: "Quién soy y cómo escribirme" },
      langage: { nom: "Lenguaje", texte: "Sesgo de género en los diálogos de cine, Koda" },
      bioacoustique: { nom: "Bioacústica", texte: "Clics de delfines, detector NBHF, OceanKit" },
    },
  },
  presentation: {
    titre: "Hola,",
    titreFin: "soy Téo.",
    bio:
      "Estudio matemáticas e informática en Aix-Marsella y me interesan el procesamiento de señales y la IA multimodal, en particular para estudiar los mamíferos marinos. También me gusta la interpretabilidad de los modelos de IA: abrir la caja negra e intentar entender cómo funciona todo.",
    travaux:
      "Me gusta la ciencia transversal: usar lo que aprendo en matemáticas e informática para desarrollar herramientas útiles en otros campos, como el procesamiento del lenguaje.",
    reste:
      "Hablo con fluidez francés, inglés y español, y pronto portugués. Sueño con seguir viajando por el mundo para hacer fotografía e investigación científica.",
    cartel: "Estudiante de matemáticas e informática",
    portrait: "Retrato de Téo Ranzi",
  },
  expo: {
    titre: "Sudamérica,",
    titreFin: "trece imágenes",
    texte: "Fotografías tomadas de julio a noviembre de 2026 con una Fujifilm X-T30 III.",
    agrandir: "Ampliar",
    fermer: "Cerrar",
    precedente: "Foto anterior",
    suivante: "Foto siguiente",
    // La barre de recherche, au-dessus des photos.
    recherche: {
      titre: "Busca con tus palabras",
      texte: "Un modelo de IA compara tu frase con las propias imágenes, sin palabras clave ni etiquetas. Es SigLIP 2, de Google, que ajusté con unas mil de mis fotos de viaje. Aquí elige entre 200 de ellas y siempre muestra las más cercanas, aunque nada coincida.",
      champ: "un caballo en una calle…",
      chercher: "Buscar",
      essayer: "Prueba:",
      attente: "Buscando… La primera búsqueda puede tardar un momento.",
      erreur: "La búsqueda libre no responde. Los ejemplos siguen funcionando.",
      resultats: "Las más cercanas a",
      resultat: "Resultado",
      effacer: "Borrar",
    },
    photos: {
      p0332: { lieu: "Salta, Argentina, durante el Mundial 2026", description: "Una multitud agita banderas argentinas en un parque, a contraluz" },
      p0413: { lieu: "Purmamarca, Argentina", description: "Un cactus al pie de una pared de roca roja, bajo un cielo azul oscuro" },
      p0428: { lieu: "Purmamarca, Argentina", description: "Una cresta naranja delante de una montaña verde y ocre" },
      p0888: { lieu: "Iquique, Chile", description: "Un quiosco y paneles de colores en una playa, delante de edificios y montañas" },
      p0903: { lieu: "Iquique, Chile", description: "Un pelícano posado en una grúa amarilla y otro en el muelle" },
      p0952: { lieu: "Iquique, Chile", description: "Barcas de pesca delante de una ciudad al pie de montañas desérticas" },
      p1243: { lieu: "Arequipa, Perú", description: "Un alto acantilado de piedra clara con un escudo tallado" },
      p1488: { lieu: "Lago Titicaca", description: "La escalera de un barco y un banderín rojo y blanco contra el cielo azul" },
      p1678: { lieu: "Salineras de Maras, Perú", description: "Pozas de sal y una montaña vistas a través de un arco de piedra" },
      p1689: { lieu: "Salineras de Maras, Perú", description: "Tres personas sentadas al borde de las pozas de sal" },
      p1914: { lieu: "Tipón, Cusco, Perú", description: "Terrazas de piedra al pie de una colina, bajo las nubes" },
      p2393: { lieu: "Glaciar cerca de La Paz, Bolivia", description: "Retrato de una mujer de pelo negro delante de montañas nevadas" },
      p2717: { lieu: "Buenos Aires, Argentina", description: "Un cruce entre dos edificios antiguos, con coches borrosos por la velocidad" },
    },
  },
  contact: {
    titre: "¿Un proyecto?",
    titreFin: "Hablemos.",
    texte: "Unas prácticas, una colaboración, una pregunta sobre alguno de mis proyectos: escríbeme.",
  },
};

export default es;
