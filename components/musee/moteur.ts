/*
 * Le moteur du musée : WebGL 1, sans dépendance et sans React.
 *
 * Il dessine les pièces en vue isométrique (faces, puis traits, puis vitres),
 * joue l'arrivée, anime les visiteurs, calcule les ombres, fait tourner le musée
 * quand on le tire et s'approche d'une salle quand on la visite.
 * Il ne dessine que si le musée est à l'écran.
 *
 * Repère du musée : x et y au sol, z vers le haut.
 */

import { CENTRE, TAILLE, type IdSalle, type Piece } from "./plan";

/*
 * Une pièce de public/musee50.json :
 *   v : sommets, 8 nombres chacun (position xyz, décalage 2D, ordre, teinte, face)
 *   i : triangles (indices dans v)
 *   l : traits, 14 nombres chacun (deux extrémités, puis ordre, teinte, épaisseur, face)
 *   a : ce qui bouge, 9 nombres par élément (sommets de/à, traits de/à, genre, phase, vecteur xyz)
 * Le décalage 2D sert aux personnages et aux plantes, qui font toujours face à la caméra.
 */
export type Modeles = Record<string, { v: number[]; i: number[]; l: number[]; a: number[][] }>;

type Options = {
  modeles: Modeles;
  pieces: Piece[];
  /** Boîte des étiquettes : le moteur la centre sur le musée et y écrit l'échelle (`--u`). */
  etiquettes: HTMLElement;
  /** Prévient quand on s'approche d'une salle, ou qu'on revient au musée entier (null). */
  surVisite: (id: IdSalle | null) => void;
  /** Prévient quand le musée est de face (true) ou tourné (false). */
  surCalage: (cale: boolean) => void;
};

export type Moteur = ReturnType<typeof lancerMusee>;

// --- Réglages ---------------------------------------------------------------

const DUREE_ARRIVEE = 6400; // ms
const DUREE_RETOUR = 1400; // ms, bouton « Remettre en place »
const DUREE_AIMANT = 500; // ms, quand on lâche le musée presque de face
const VITESSE_VISITE = 4.5; // plus grand = on s'approche plus vite d'une salle
const IMAGE = 30; // ms entre deux images quand seuls les visiteurs bougent
const DEPART = { lacet: -5.4, tangage: 0.3, zoom: 0.72 }; // la vue au début de l'arrivée

/** En dessous de cette largeur, le musée passe sous le titre. Même valeur que `--breakpoint-lg`. */
const LARGE = 900;

/** Inclinaison de la vue isométrique : les trois axes ont la même longueur à l'écran. */
const ISO = Math.asin(1 / Math.sqrt(3));
const RACCOURCI = Math.sqrt(2 / 3); // longueur d'un axe à l'écran dans cette vue

/** Le soleil : à gauche du musée, assez haut. Les ombres partent donc vers la droite. */
const SOLEIL = { angle: Math.atan2(0.55, -0.4), hauteur: Math.atan2(1, 0.68) };
const TAILLE_OMBRES = 2048; // côté de l'image des ombres, en pixels
const RAYON_OMBRES = 48; // demi-largeur éclairée, en unités : tout le musée doit y tenir

// --- Shaders ----------------------------------------------------------------

/*
 * Caméra : uR, uU, uV = droite, haut et direction de vue. Projection
 * orthographique : on projette sur ces trois axes, sans perspective.
 */
const COMMUN = `
  precision highp float;
  uniform vec3 uT, uC, uR, uU, uV;
  uniform vec2 uS, uO;
  uniform float uTemps, uBiais; // secondes ; décalage qui départage les dessins posés sur un mur
  attribute vec2 aA; attribute vec3 aV; // animation : genre et phase, vecteur
  vec3 monde(vec3 p, vec2 b) { return p + uT + vec3(0., 0., b.y) + uR * b.x * ${RACCOURCI.toFixed(5)}; }
  vec4 ecran(vec3 w, float avance) {
    vec3 q = w - uC;
    return vec4(dot(q, uR) * uS.x + uO.x, dot(q, uU) * uS.y + uO.y, -(dot(q, uV) + avance) / 110., 1.);
  }
  // Mur vu de dos : on ne le dessine pas, pour voir l'intérieur quand le musée tourne.
  bool dos(float face) {
    if (face < .5) return false;
    return (face < 1.5 ? uV.x : face < 2.5 ? uV.y : uV.z) < .002;
  }
  const vec4 DEHORS = vec4(2., 2., 2., 1.);

  // Aller-retour entre 0 et 1, avec une pause à chaque bout. sens : 1 à l'aller, -1 au retour.
  float allerRetour(float s, out float sens) {
    float m = mod(s, 2.);
    sens = m < 1. ? 1. : -1.;
    return clamp((m < 1. ? m : 2. - m) * 1.2 - .1, 0., 1.);
  }
  // Déplace un sommet selon son genre d'animation. Renvoie false s'il est caché à cet instant.
  bool vie(inout vec3 p, inout vec2 b) {
    float genre = aA.x, phase = aA.y, sens;
    if (genre < .5) return true;
    float regard = dot(aV, uR) < 0. ? -1. : 1.;
    bool figure = b != vec2(0.); // une silhouette, pas son ombre au sol
    if (genre < 1.5) { // se balance : visiteur immobile, plante, arbre
      b.x += (sin(uTemps * 1.3 + phase) * .03 + sin(uTemps * .47 + phase * 2.) * .025) * b.y;
    } else if (genre < 2.5) { // marche le long du vecteur, puis revient
      float k = allerRetour(uTemps * 1.1 / length(aV) + phase, sens);
      p += aV * k;
      if (figure) { b.x *= sens * regard; if (k > 0. && k < 1.) b.y += abs(sin(uTemps * 6. + phase)) * .09; }
    } else if (genre < 3.5) { // monte et descend un escalier ; phase = marches + marche de départ / 100
      float n = floor(phase), depart = floor(fract(phase) * 100. + .5);
      float s = mod(uTemps * .8 + depart, 2. * n);
      sens = s < n ? 1. : -1.;
      float c = s < n ? s : 2. * n - s, saut = smoothstep(.3, .7, fract(c));
      p += aV * (floor(c) + saut - depart);
      if (figure) { b.x *= sens * regard; b.y += sin(saut * 3.1416) * .35; }
    } else if (genre < 4.5) { // le dauphin tourne dans son bassin (vecteur = centre xy et rayon) et s'enroule sur son cercle
      float u = p.x - aV.x, a = uTemps * .75 + phase - u / aV.z;
      p = vec3(aV.xy + aV.z * vec2(cos(a), sin(a)), p.z + sin(uTemps * 5. - u * 2.5) * .05 * (1. + u) + sin(uTemps * .7) * .12);
    } else if (genre < 5.5) { // le spectrogramme défile vers la gauche et recommence
      p.x += mod(phase - uTemps * .5, aV.x) - phase;
    } else if (genre < 6.5) { // envahisseur : deux pas de côté, un pas en haut
      p.x += (mod(floor(uTemps * 2. + phase), 2.) - .5) * .16;
      p.z += mod(floor((uTemps * 2. + phase) * .25), 2.) * .14;
    } else if (genre < 7.5) { // le terminal tape ses lignes l'une après l'autre
      return mod(uTemps + 6., 9.) > phase;
    } else if (genre < 8.5) { // la tête de la machine de Turing lit le ruban case par case
      float s = uTemps / 1.3, k = floor(s);
      float a = abs(mod(k + 3., 12.) - 6.) - 3., d = abs(mod(k + 4., 12.) - 6.) - 3.;
      p += aV * mix(a, d, smoothstep(.55, .95, fract(s)));
    } else if (genre < 9.5) { // rond dans l'eau : grandit autour du centre (vecteur)
      p.xy = aV.xy + (p.xy - aV.xy) * (.15 + .85 * fract(uTemps * .22 + phase));
    } else if (genre < 10.5) { // filet de la cascade : tombe en accélérant (vecteur = hauteur, chutes par seconde)
      float f = fract(uTemps * aV.y + phase);
      p.z -= aV.x * mix(f, f * f, .5);
    } else { // écume : gonfle et retombe
      b *= .85 + .2 * sin(uTemps * 7. + phase);
    }
    return true;
  }`;

const FACES_SOMMETS = `${COMMUN}
  attribute vec3 aP; attribute vec2 aB; attribute vec3 aK;
  uniform vec3 uLD, uLH, uLV, uLC; // le soleil vu comme une caméra : droite, haut, direction, point visé
  uniform float uRayon;            // demi-largeur éclairée
  varying float vC, vPlat;
  varying vec3 vMonde, vSoleil;
  void main() {
    vec3 p = aP; vec2 b = aB;
    bool visible = vie(p, b);
    vMonde = monde(p, b);
    vec3 q = vMonde - uLC;
    vSoleil = vec3(dot(q, uLD) / uRayon, dot(q, uLH) / uRayon, -dot(q, uLV) / 110.) * .5 + .5;
    vC = aK.y;
    vPlat = aB == vec2(0.) ? 1. : 0.;
    gl_Position = dos(aK.z) || !visible ? DEHORS : ecran(vMonde, aK.x * uBiais);
  }`;

// L'image des ombres : le musée vu depuis le soleil, où chaque pixel retient la distance
// (rangée dans trois couleurs). Un point plus loin que cette distance est à l'ombre.
const OMBRES_PIXELS = `
  precision highp float;
  varying float vC;
  void main() {
    if (vC > 4.5 && vC < 6.5) discard; // le verre laisse passer la lumière
    vec3 d = fract(gl_FragCoord.z * vec3(1., 255., 65025.));
    gl_FragColor = vec4(d - d.yzz * vec3(1. / 255., 1. / 255., 0.), 1.);
  }`;

// Les teintes sont des mélanges entre le papier et l'accent : une seule couleur à changer.
const FACES_PIXELS = `
  #extension GL_OES_standard_derivatives : enable
  precision highp float;
  varying float vC, vPlat;
  varying vec3 vMonde, vSoleil;
  uniform sampler2D uOmbres;
  uniform float uEfface; // 0 : normal, 1 : fondu dans la page
  uniform vec3 uPage;    // couleur de la page
  uniform vec3 uA;       // accent
  uniform float uSurvol; // 1 si la salle est survolée
  uniform float uId;     // > 0 : on dessine le numéro de la pièce, pas sa couleur

  float cache(vec2 d) {
    vec3 c = texture2D(uOmbres, vSoleil.xy + d / ${TAILLE_OMBRES}.).rgb;
    return vSoleil.z - .0007 > dot(c, vec3(1., 1. / 255., 1. / 65025.)) ? 1. : 0.;
  }
  float ombre() {
    #ifdef GL_OES_standard_derivatives
      if (vPlat < .5 || vSoleil != clamp(vSoleil, 0., 1.)) return 0.;
      vec3 n = normalize(cross(dFdy(vMonde), dFdx(vMonde)));
      if (n.y < .5 && n.z < .5) return 0.; // face tournée ailleurs que vers le soleil : sa teinte suffit
      return (cache(vec2(-.5, -.5)) + cache(vec2(.5, -.5)) + cache(vec2(-.5, .5)) + cache(vec2(.5, .5))) * .25;
    #else
      return 0.;
    #endif
  }
  void peint(vec3 papier, vec3 c) {
    c *= mix(vec3(1.), mix(papier, uA, .3), ombre());
    gl_FragColor = vec4(mix(c, uPage, uEfface), 1.);
  }

  void main() {
    if (uId > 0.) { gl_FragColor = vec4(uId / 255., 0., 0., 1.); return; }
    vec3 papier = vec3(.984, .980, .965);
    if (vC > 9.5) { peint(papier, vec3(.988, .968, .925)); return; } // tranche des murs, toits
    if (vC > 8.5) { peint(papier, uA * .36); return; }         // fenêtres
    if (vC > 6.5) { peint(papier, mix(papier, uA, vC < 7.5 ? .36 : .93)); return; } // façades
    if (vC > 4.5) {                                                      // vitres et eau
      float a = (vC < 5.5 ? .12 : .3) * (1. - uEfface);
      gl_FragColor = vec4(mix(papier, uA, vC < 5.5 ? 0. : .6) * a, a);
      return;
    }
    float m = vC < .5 ? 0. : vC < 1.5 ? .09 : vC < 2.5 ? .24 : vC < 3.5 ? 1. : .2 * uSurvol; // 4 = sol
    peint(papier, mix(papier, uA, m));
  }`;

// Un trait = un rectangle étiré à l'écran, pour garder la même épaisseur partout.
const TRAITS_SOMMETS = `${COMMUN}
  attribute vec3 aP, aQ; attribute vec2 aB, aD; attribute vec4 aK; attribute vec2 aE;
  uniform vec2 uPx; uniform float uW;
  varying float vC;
  void main() {
    vC = aK.y;
    vec3 p = aP, q = aQ; vec2 pb = aB, qb = aD;
    bool visible = vie(p, pb);
    vie(q, qb);
    // Un trait du spectrogramme ou du dauphin ne doit pas traverser l'image quand il recommence.
    if (dos(aK.w) || !visible) { gl_Position = DEHORS; return; }
    vec4 a = ecran(monde(p, pb), aK.x * uBiais + .012), b = ecran(monde(q, qb), aK.x * uBiais + .012);
    vec2 d = (b.xy - a.xy) / uPx;
    float l = length(d);
    d = l > .001 ? d / l : vec2(1., 0.);
    vec4 c = aE.x < .5 ? a : b;
    c.xy += (vec2(-d.y, d.x) * aE.y + d * (aE.x * 2. - 1.) * .6) * aK.z * uW * uPx;
    gl_Position = c;
  }`;

const TRAITS_PIXELS = `
  precision highp float;
  varying float vC;
  uniform vec3 uA, uPage;
  uniform float uEfface;
  void main() { gl_FragColor = vec4(mix(vC < .5 ? vec3(.984, .980, .965) : vC > 8.5 ? uA * .42 : uA, uPage, uEfface), 1.); }`;

// --- Carte graphique --------------------------------------------------------

type Programme = {
  programme: WebGLProgram;
  u: Record<string, WebGLUniformLocation | null>;
  a: Record<string, number>;
};

function compile(gl: WebGLRenderingContext, sommets: string, pixels: string): Programme {
  const programme = gl.createProgram()!;
  const sources = [
    [gl.VERTEX_SHADER, sommets],
    [gl.FRAGMENT_SHADER, pixels],
  ] as const;
  for (const [type, source] of sources) {
    const shader = gl.createShader(type)!;
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
      throw new Error(gl.getShaderInfoLog(shader) ?? "shader");
    }
    gl.attachShader(programme, shader);
    gl.deleteShader(shader); // sera libéré avec le programme
  }
  gl.linkProgram(programme);

  const u: Programme["u"] = {};
  for (let i = 0; i < gl.getProgramParameter(programme, gl.ACTIVE_UNIFORMS); i++) {
    const { name } = gl.getActiveUniform(programme, i)!;
    u[name] = gl.getUniformLocation(programme, name);
  }
  const a: Programme["a"] = {};
  for (let i = 0; i < gl.getProgramParameter(programme, gl.ACTIVE_ATTRIBUTES); i++) {
    const { name } = gl.getActiveAttrib(programme, i)!;
    a[name] = gl.getAttribLocation(programme, name);
  }
  return { programme, u, a };
}

/** Tout ce qui vit dans la carte graphique, avec de quoi le libérer. */
function chargeCarte(gl: WebGLRenderingContext, modeles: Modeles, pieces: Piece[]) {
  gl.getExtension("OES_element_index_uint"); // indices sur 32 bits
  gl.getExtension("OES_standard_derivatives"); // orientation des faces, pour les ombres
  const tampons: WebGLBuffer[] = [];
  const tampon = (cible: number, donnees: Float32Array | Uint32Array) => {
    const b = gl.createBuffer()!;
    gl.bindBuffer(cible, b);
    gl.bufferData(cible, donnees, gl.STATIC_DRAW);
    tampons.push(b);
    return b;
  };

  const faces = compile(gl, FACES_SOMMETS, FACES_PIXELS);
  const traits = compile(gl, TRAITS_SOMMETS, TRAITS_PIXELS);
  const ombres = compile(gl, FACES_SOMMETS, OMBRES_PIXELS);

  const maille = (nom: string) => {
    const { v, i: triangles, l, a } = modeles[nom];

    // L'animation de chaque sommet et de chaque trait : genre, phase, vecteur (zéros = immobile).
    const animeSommets = new Float32Array((v.length / 8) * 5);
    const animeTraits = new Float32Array((l.length / 14) * 5);
    for (const [v0, v1, t0, t1, ...animation] of a) {
      for (let i = v0; i < v1; i++) animeSommets.set(animation, i * 5);
      for (let i = t0; i < t1; i++) animeTraits.set(animation, i * 5);
    }
    const faces = new Float32Array((v.length / 8) * PAS_FACES);
    for (let i = 0; i < v.length / 8; i++) {
      faces.set(v.slice(i * 8, i * 8 + 8), i * PAS_FACES);
      faces.set(animeSommets.subarray(i * 5, i * 5 + 5), i * PAS_FACES + 8);
    }

    // La boîte qui contient la pièce : [x, y, z] mini et maxi.
    const mini = [Infinity, Infinity, Infinity];
    const maxi = [-Infinity, -Infinity, -Infinity];
    v.forEach((x, i) => {
      const axe = i % 8;
      if (axe < 3) [mini[axe], maxi[axe]] = [Math.min(mini[axe], x), Math.max(maxi[axe], x)];
    });

    // Les vitres se dessinent en dernier, par transparence : on les met à la fin.
    const opaques: number[] = [];
    const vitres: number[] = [];
    for (let i = 0; i < triangles.length; i += 3) {
      const teinte = v[triangles[i] * 8 + 6];
      (teinte > 4.5 && teinte < 6.5 ? vitres : opaques).push(...triangles.slice(i, i + 3));
    }

    // Chaque trait devient 4 sommets (début/fin, gauche/droite) et 2 triangles.
    const n = l.length / 14;
    const sommets = new Float32Array(n * 4 * PAS_TRAITS);
    const indices = new Uint32Array(n * 6);
    for (let i = 0; i < n; i++) {
      const trait = l.slice(i * 14, i * 14 + 14);
      for (let coin = 0; coin < 4; coin++) {
        const debut = (i * 4 + coin) * PAS_TRAITS;
        sommets.set([...trait, coin >> 1, coin & 1 ? 1 : -1], debut);
        sommets.set(animeTraits.subarray(i * 5, i * 5 + 5), debut + 16);
      }
      indices.set([0, 1, 2, 2, 1, 3].map((q) => q + i * 4), i * 6);
    }

    return {
      boite: { mini, maxi },
      sommets: tampon(gl.ARRAY_BUFFER, faces),
      triangles: tampon(gl.ELEMENT_ARRAY_BUFFER, new Uint32Array([...opaques, ...vitres])),
      opaques: opaques.length,
      vitres: vitres.length,
      traits: tampon(gl.ARRAY_BUFFER, sommets),
      trianglesTraits: tampon(gl.ELEMENT_ARRAY_BUFFER, indices),
      nTraits: indices.length,
    };
  };
  const mailles = Object.fromEntries([...new Set(pieces.map((p) => p.m))].map((nom) => [nom, maille(nom)]));

  /** Une image carrée hors écran, dans laquelle on peut dessiner. */
  const imageCachee = (cote: number) => {
    const texture = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, texture);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, cote, cote, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
    for (const reglage of [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER]) gl.texParameteri(gl.TEXTURE_2D, reglage, gl.NEAREST);
    for (const reglage of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D, reglage, gl.CLAMP_TO_EDGE);
    const profondeur = gl.createRenderbuffer();
    gl.bindRenderbuffer(gl.RENDERBUFFER, profondeur);
    gl.renderbufferStorage(gl.RENDERBUFFER, gl.DEPTH_COMPONENT16, cote, cote);
    const image = gl.createFramebuffer();
    gl.bindFramebuffer(gl.FRAMEBUFFER, image);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, texture, 0);
    gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.RENDERBUFFER, profondeur);
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    return { image, texture, profondeur };
  };
  const viseur = imageCachee(1); // on y dessine ce qui est sous le curseur
  const soleil = imageCachee(TAILLE_OMBRES); // et ici le musée vu du soleil

  return {
    faces,
    traits,
    ombres,
    mailles,
    viseur,
    soleil,
    libere() {
      for (const lieu of [...Object.values(faces.a), ...Object.values(traits.a)]) gl.disableVertexAttribArray(lieu);
      tampons.forEach((b) => gl.deleteBuffer(b));
      gl.deleteProgram(faces.programme);
      gl.deleteProgram(traits.programme);
      gl.deleteProgram(ombres.programme);
      for (const { image, texture, profondeur } of [viseur, soleil]) {
        gl.deleteFramebuffer(image);
        gl.deleteRenderbuffer(profondeur);
        gl.deleteTexture(texture);
      }
    },
  };
}

// Où lire chaque attribut dans un sommet : [nom, combien de nombres, à partir duquel].
type Attribut = [nom: string, taille: number, debut: number];
const PAS_FACES = 13; // nombres par sommet : 8 du fichier, 5 d'animation
const PAS_TRAITS = 21; // 14 du fichier, 2 pour le coin, 5 d'animation
const ATTRIBUTS_FACES: Attribut[] = [["aP", 3, 0], ["aB", 2, 3], ["aK", 3, 5], ["aA", 2, 8], ["aV", 3, 10]];
const ATTRIBUTS_TRAITS: Attribut[] = [
  ["aP", 3, 0], ["aB", 2, 3], ["aQ", 3, 5], ["aD", 2, 8], ["aK", 4, 10], ["aE", 2, 14],
  ["aA", 2, 16], ["aV", 3, 18],
];

// --- Le moteur --------------------------------------------------------------

/** Ramène un angle entre -π et π. */
const tour = (angle: number) => Math.atan2(Math.sin(angle), Math.cos(angle));
const borne = (x: number, min: number, max: number) => Math.max(min, Math.min(max, x));

/** Lance le musée dans `toile`. Renvoie `null` si le navigateur n'a pas WebGL. */
export function lancerMusee(toile: HTMLCanvasElement, options: Options) {
  const { modeles, pieces, etiquettes, surVisite, surCalage } = options;
  const gl = toile.getContext("webgl", { antialias: true, alpha: true });
  if (!gl) return null;

  let carte = chargeCarte(gl, modeles, pieces);

  // L'accent vient du CSS : la couleur de texte du canvas (classe `text-accent`).
  const rvb = (couleur: string) => couleur.match(/[\d.]+/g)!.slice(0, 3).map((c) => Number(c) / 255);
  const accent = rvb(getComputedStyle(toile).color);
  const page = rvb(getComputedStyle(document.body).backgroundColor);
  const calme = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  // L'état de la vue. `posees` : nombre de pièces déjà arrivées (Infinity = toutes).
  const vue = { lacet: 0, tangage: ISO, zoom: 1, posees: Infinity };
  let animation: { debut: number; duree: number; de: typeof vue; arrivee: boolean } | null = null;
  let prise: { x: number; y: number; lacet: number; tangage: number; bouge: boolean } | null = null;
  let survol: IdSalle | null = null;
  let aRedessiner = true;
  let aLEcran = true;
  let temps = 0; // l'horloge des visiteurs, en secondes
  let cadre = { l: 0, h: 0, u: 1, x: 0.5, y: 0.5 };

  // La visite d'une salle. Chaque valeur glisse doucement vers son but (voir `suit`).
  let visitee = -1; // rang de la pièce visitée, -1 pour le musée entier
  const visite = {
    part: 0, // 0 : musée entier, 1 : tout près de la salle
    grossi: 1,
    centre: [...CENTRE],
    monte: 0, // petit écran : la salle remonte, pour laisser la place au texte (part de la hauteur)
    efface: pieces.map(() => 0), // fondu de chaque pièce dans la page
    envol: pieces.map(() => 0), // les pièces qui cachent la salle s'envolent
  };

  const ecart = () => Math.abs(vue.lacet) + Math.abs(vue.tangage - ISO);
  const previent = () => surCalage(ecart() < 0.004 && !prise && !animation);
  const deFace = () => Object.assign(vue, { lacet: 0, tangage: ISO, zoom: 1, posees: Infinity });

  /** Taille du canvas, échelle (`u` : pixels par unité) et place du musée dans la page. */
  function mesure() {
    const l = toile.clientWidth;
    const h = toile.clientHeight;
    const densite = Math.min(window.devicePixelRatio || 1, 2);
    const [pl, ph] = [Math.round(l * densite), Math.round(h * densite)];
    if (toile.width !== pl) toile.width = pl;
    if (toile.height !== ph) toile.height = ph;
    cadre =
      l < LARGE // petit écran : sous le titre ; grand écran : à droite du titre
        ? { l, h, u: Math.min((l - 24) / TAILLE.largeur, (h - 330) / TAILLE.hauteur), x: 0.5, y: 0.6 }
        : { l, h, u: Math.min((l * 0.6) / TAILLE.largeur, (h - 56) / TAILLE.hauteur), x: 0.665, y: 0.5 };
  }

  /** Les trois axes d'une caméra placée dans une direction : `a` autour du musée, `hauteur` au-dessus du sol. */
  function axes(a: number, hauteur: number) {
    const [s, c] = [Math.sin(a), Math.cos(a)];
    const [st, ct] = [Math.sin(hauteur), Math.cos(hauteur)];
    return { direction: [c * ct, s * ct, st], droite: [s, -c, 0], haut: [-c * st, -s * st, ct] };
  }

  /** Position d'une pièce : pendant l'arrivée, elle glisse vers sa place le long d'un axe. */
  function position(piece: Piece, rang: number) {
    const reste = (1 - borne(vue.posees - rang, 0, 1)) ** 3 * 60;
    const p = [...piece.p];
    if (rang > 0) p[(rang + 2) % 3] += reste; // tour à tour : par le haut, par x, par y
    p[2] += visite.envol[rang] * 70;
    return p;
  }

  function prepare({ programme, u }: Programme) {
    const { direction, droite, haut } = axes(Math.PI / 4 + vue.lacet, vue.tangage);
    const echelle = (cadre.u / RACCOURCI) * vue.zoom * visite.grossi;
    gl!.useProgram(programme);
    gl!.uniform3fv(u.uC, visite.centre);
    gl!.uniform3fv(u.uR, droite);
    gl!.uniform3fv(u.uU, haut);
    gl!.uniform3fv(u.uV, direction);
    gl!.uniform3fv(u.uA, accent);
    gl!.uniform3fv(u.uPage, page);
    gl!.uniform1f(u.uTemps, temps);
    gl!.uniform1f(u.uBiais, 0.001);
    gl!.uniform2f(u.uS, (echelle * 2) / cadre.l, (echelle * 2) / cadre.h);
    gl!.uniform2f(u.uO, cadre.x * 2 - 1, 1 - (cadre.y - visite.monte) * 2);
  }

  function branche({ a }: Programme, tampon: WebGLBuffer, attributs: Attribut[], pas: number) {
    gl!.bindBuffer(gl!.ARRAY_BUFFER, tampon);
    for (const [nom, taille, debut] of attributs) {
      gl!.enableVertexAttribArray(a[nom]);
      gl!.vertexAttribPointer(a[nom], taille, gl!.FLOAT, false, pas * 4, debut * 4);
    }
  }

  /** La pièce est-elle là ? (pas encore arrivée, ou envolée pendant une visite : non) */
  const presente = (rang: number) => vue.posees > rang && visite.envol[rang] < 0.99;

  /** Largeur éclairée : resserrée sur la salle visitée, pour des ombres plus nettes de près. */
  const rayon = () => Math.max(16, RAYON_OMBRES / visite.grossi);

  /** Dessine le musée vu du soleil, pour savoir ensuite ce qui est à l'ombre. */
  function dessineOmbres() {
    const { ombres, mailles, soleil } = carte;
    const { direction, droite, haut } = axes(SOLEIL.angle, SOLEIL.hauteur);
    gl!.bindFramebuffer(gl!.FRAMEBUFFER, soleil.image);
    gl!.viewport(0, 0, TAILLE_OMBRES, TAILLE_OMBRES);
    efface([1, 1, 1, 1]);
    gl!.useProgram(ombres.programme);
    gl!.uniform3fv(ombres.u.uC, visite.centre);
    gl!.uniform3fv(ombres.u.uR, droite);
    gl!.uniform3fv(ombres.u.uU, haut);
    gl!.uniform3fv(ombres.u.uV, direction);
    gl!.uniform2f(ombres.u.uS, 1 / rayon(), 1 / rayon());
    gl!.uniform2f(ombres.u.uO, 0, 0);
    gl!.uniform1f(ombres.u.uTemps, temps);
    gl!.uniform1f(ombres.u.uBiais, 0);
    pieces.forEach((piece, rang) => {
      if (!presente(rang)) return;
      const maille = mailles[piece.m];
      gl!.uniform3fv(ombres.u.uT, position(piece, rang));
      branche(ombres, maille.sommets, ATTRIBUTS_FACES, PAS_FACES);
      gl!.bindBuffer(gl!.ELEMENT_ARRAY_BUFFER, maille.triangles);
      gl!.drawElements(gl!.TRIANGLES, maille.opaques, gl!.UNSIGNED_INT, 0);
    });
    gl!.bindFramebuffer(gl!.FRAMEBUFFER, null);
  }

  function dessineFaces(quoi: "opaques" | "vitres" | "numeros") {
    const { faces, mailles, soleil } = carte;
    prepare(faces);
    const { direction, droite, haut } = axes(SOLEIL.angle, SOLEIL.hauteur);
    gl!.uniform3fv(faces.u.uLD, droite);
    gl!.uniform3fv(faces.u.uLH, haut);
    gl!.uniform3fv(faces.u.uLV, direction);
    gl!.uniform3fv(faces.u.uLC, visite.centre);
    gl!.uniform1f(faces.u.uRayon, rayon());
    gl!.bindTexture(gl!.TEXTURE_2D, soleil.texture);
    pieces.forEach((piece, rang) => {
      if (!presente(rang)) return;
      const maille = mailles[piece.m];
      const [nombre, debut] = quoi === "vitres" ? [maille.vitres, maille.opaques] : [maille.opaques, 0];
      if (!nombre) return;
      gl!.uniform3fv(faces.u.uT, position(piece, rang));
      gl!.uniform1f(faces.u.uEfface, visite.efface[rang]);
      gl!.uniform1f(faces.u.uId, quoi === "numeros" ? rang + 1 : 0);
      gl!.uniform1f(faces.u.uSurvol, piece.id && piece.id === survol ? 1 : 0);
      branche(faces, maille.sommets, ATTRIBUTS_FACES, PAS_FACES);
      gl!.bindBuffer(gl!.ELEMENT_ARRAY_BUFFER, maille.triangles);
      gl!.drawElements(gl!.TRIANGLES, nombre, gl!.UNSIGNED_INT, debut * 4);
    });
  }

  function dessineTraits() {
    const { traits, mailles } = carte;
    prepare(traits);
    gl!.uniform2f(traits.u.uPx, 2 / cadre.l, 2 / cadre.h);
    gl!.uniform1f(traits.u.uW, borne(cadre.u / 40, 0.36, 0.6));
    pieces.forEach((piece, rang) => {
      if (!presente(rang)) return;
      const maille = mailles[piece.m];
      gl!.uniform3fv(traits.u.uT, position(piece, rang));
      gl!.uniform1f(traits.u.uEfface, visite.efface[rang]);
      branche(traits, maille.traits, ATTRIBUTS_TRAITS, PAS_TRAITS);
      gl!.bindBuffer(gl!.ELEMENT_ARRAY_BUFFER, maille.trianglesTraits);
      gl!.drawElements(gl!.TRIANGLES, maille.nTraits, gl!.UNSIGNED_INT, 0);
    });
  }

  function efface([r, v, b, a] = [0, 0, 0, 0]) {
    gl!.enable(gl!.DEPTH_TEST);
    gl!.depthFunc(gl!.LEQUAL);
    gl!.disable(gl!.BLEND);
    gl!.clearColor(r, v, b, a);
    gl!.clear(gl!.COLOR_BUFFER_BIT | gl!.DEPTH_BUFFER_BIT);
  }

  function dessine() {
    dessineOmbres();
    gl!.viewport(0, 0, toile.width, toile.height);
    efface();
    dessineFaces("opaques");
    dessineTraits();
    gl!.enable(gl!.BLEND);
    gl!.blendFunc(gl!.ONE, gl!.ONE_MINUS_SRC_ALPHA);
    gl!.depthMask(false);
    dessineFaces("vitres");
    gl!.depthMask(true);

    // Les étiquettes n'ont de sens que de face : elles s'effacent dès que ça tourne.
    const opacite = Math.max(0, 1 - ecart() * 14) * Math.max(0, 1 - visite.part * 4);
    etiquettes.style.opacity = String(opacite);
    etiquettes.style.visibility = opacite < 0.05 ? "hidden" : "visible";
    etiquettes.style.left = `${cadre.x * cadre.l}px`;
    etiquettes.style.top = `${cadre.y * cadre.h}px`;
    etiquettes.style.setProperty("--u", String(cadre.u * vue.zoom));
  }

  /** La salle sous le curseur : on dessine les numéros des pièces dans l'image d'un pixel. */
  function vise(e: PointerEvent): IdSalle | null {
    const bord = toile.getBoundingClientRect();
    const x = Math.floor(((e.clientX - bord.left) / bord.width) * toile.width);
    const y = Math.floor((1 - (e.clientY - bord.top) / bord.height) * toile.height);
    const pixel = new Uint8Array(4);
    gl!.bindFramebuffer(gl!.FRAMEBUFFER, carte.viseur.image);
    gl!.viewport(-x, -y, toile.width, toile.height);
    efface();
    dessineFaces("numeros");
    gl!.readPixels(0, 0, 1, 1, gl!.RGBA, gl!.UNSIGNED_BYTE, pixel);
    gl!.bindFramebuffer(gl!.FRAMEBUFFER, null);
    return pieces[pixel[0] - 1]?.id ?? null;
  }

  function survole(id: IdSalle | null) {
    if (id === survol) return;
    survol = id;
    aRedessiner = true;
  }

  // --- Visite d'une salle ---

  /** La boîte d'une pièce, à sa place dans le musée. */
  function boite(rang: number) {
    const { m, p } = pieces[rang];
    const { mini, maxi } = carte.mailles[m].boite;
    return { mini: mini.map((x, axe) => x + p[axe]), maxi: maxi.map((x, axe) => x + p[axe]) };
  }

  /** La pièce `rang` gêne-t-elle la salle, vue de face ? Elle s'y superpose à l'écran, sans être derrière. */
  function gene(rang: number, salle: number) {
    const [a, b] = [boite(rang), boite(salle)];
    if (pieces[rang].m === "jardin") return false; // il entoure l'accueil sans le cacher
    if ([0, 1, 2].some((axe) => b.mini[axe] >= a.maxi[axe] - 0.6)) return false;
    // Une boîte vue en isométrie est un hexagone : on compare ses étendues sur trois directions de l'écran.
    const seSuivent = (f: (x: number[]) => number, g: (x: number[]) => number) =>
      f(a.maxi) - g(a.mini) <= f(b.mini) - g(b.maxi) + 0.5 || f(b.maxi) - g(b.mini) <= f(a.mini) - g(a.maxi) + 0.5;
    return !(
      seSuivent((x) => x[0], (x) => x[1]) ||
      seSuivent((x) => x[0], (x) => x[2]) ||
      seSuivent((x) => x[1], (x) => x[2])
    );
  }

  /** Où doit aller la vue pour la visite en cours. */
  function but() {
    if (visitee < 0) return { centre: CENTRE as number[], grossi: 1, monte: 0 };
    const { mini, maxi } = boite(visitee);
    const cote = maxi[0] - mini[0] + maxi[1] - mini[1];
    // Petit écran : entre le titre (175 px) et le texte de la salle (225 px).
    const petit = cadre.l < LARGE;
    const [l, h] = petit ? [cadre.l - 32, cadre.h - 400] : [cadre.l * 0.56, cadre.h - 110];
    const monte = petit ? cadre.y - (cadre.h - 50) / 2 / cadre.h : 0;
    const echelle = Math.min(l / (cote * Math.cos(Math.PI / 6)), h / (cote / 2 + maxi[2] - mini[2]));
    return { centre: mini.map((x, axe) => (x + maxi[axe]) / 2), grossi: Math.max(1, echelle / cadre.u), monte };
  }

  /** Rapproche la vue de son but ; `dt` en secondes. */
  function suit(dt: number) {
    const k = calme ? 1 : 1 - Math.exp(-dt * VITESSE_VISITE);
    let reste = 0;
    const vers = (x: number, cible: number) => {
      const pas = cible - x;
      reste = Math.max(reste, Math.abs(pas));
      return Math.abs(pas) < 0.0005 ? cible : x + pas * k;
    };
    const { centre, grossi, monte } = but();
    visite.part = vers(visite.part, visitee < 0 ? 0 : 1);
    visite.grossi = vers(visite.grossi, grossi);
    visite.monte = vers(visite.monte, monte);
    visite.centre = visite.centre.map((x, axe) => vers(x, centre[axe]));
    pieces.forEach((_, rang) => {
      const autre = visitee >= 0 && rang !== visitee;
      visite.efface[rang] = vers(visite.efface[rang], autre ? 0.86 : 0);
      visite.envol[rang] = vers(visite.envol[rang], autre && gene(rang, visitee) ? 1 : 0);
    });
    if (reste > 0) aRedessiner = true;
  }

  /** S'approche d'une salle, ou revient au musée entier (`null`). */
  function vaVoir(id: IdSalle | null) {
    const rang = id ? pieces.findIndex((piece) => piece.id === id) : -1;
    if (rang === visitee) return;
    visitee = rang;
    survole(null);
    if (animation || ecart() > 0.004) anime(DUREE_AIMANT);
    aRedessiner = true;
    surVisite(id);
  }

  // --- Animations ---

  function anime(duree: number, arrivee = false) {
    if (calme) {
      animation = null;
      deFace();
    } else {
      if (arrivee) Object.assign(vue, DEPART, { posees: 1 });
      else Object.assign(vue, { lacet: tour(vue.lacet), posees: Infinity });
      animation = { debut: performance.now(), duree, de: { ...vue }, arrivee };
    }
    aRedessiner = true;
    previent();
  }

  function avance(t: number) {
    if (!animation) return;
    const { debut, duree, de, arrivee } = animation;
    const k = borne((t - debut) / duree, 0, 1);
    const reste = (1 - k) ** 2 * (1 + 2 * k); // départ et arrivée en douceur
    vue.lacet = de.lacet * reste;
    vue.tangage = ISO + (de.tangage - ISO) * reste;
    vue.zoom = 1 + (de.zoom - 1) * reste;
    // Toutes les pièces sont posées un peu avant la fin de la rotation.
    if (arrivee) vue.posees = Math.max(1, Math.min(1, k * 1.18) * pieces.length);
    aRedessiner = true;
    if (k === 1) {
      animation = null;
      deFace();
      previent();
    }
  }

  let raf = 0;
  let avant = 0; // date de l'image précédente
  let dernier = 0; // date du dernier dessin
  function image(t: number) {
    raf = requestAnimationFrame(image);
    const dt = Math.min(0.1, (t - avant) / 1000);
    avant = t;
    if (!aLEcran) return; // le temps s'arrête aussi : on retrouve les visiteurs où on les a laissés
    if (toile.clientWidth !== cadre.l || toile.clientHeight !== cadre.h) {
      mesure();
      aRedessiner = true;
    }
    avance(t);
    suit(dt);
    if (!calme) temps += dt;
    if (aRedessiner || (!calme && t - dernier >= IMAGE)) {
      aRedessiner = false;
      dernier = t;
      dessine();
    }
  }

  // --- Souris et doigt ---

  function appuie(e: PointerEvent) {
    if (e.button) return;
    prise = { x: e.clientX, y: e.clientY, lacet: 0, tangage: 0, bouge: false };
    toile.setPointerCapture(e.pointerId);
  }

  function bouge(e: PointerEvent) {
    const doigt = e.pointerType === "touch";
    if (!prise) {
      if (doigt || animation) return;
      const id = vise(e);
      survole(id);
      toile.style.cursor = id ? "pointer" : "";
      return;
    }
    if (!prise.bouge) {
      // Un petit geste reste un clic ; au doigt, seul l'horizontal compte (le vertical fait défiler la page).
      const [dx, dy] = [e.clientX - prise.x, e.clientY - prise.y];
      if (doigt ? Math.abs(dx) < 8 : Math.hypot(dx, dy) < 5) return;
      animation = null;
      vue.posees = Infinity;
      prise = { x: e.clientX, y: e.clientY, lacet: vue.lacet, tangage: vue.tangage, bouge: true };
    }
    vue.lacet = prise.lacet + (e.clientX - prise.x) * 0.0075;
    if (!doigt) vue.tangage = borne(prise.tangage + (e.clientY - prise.y) * 0.005, 0.05, 1.35);
    vue.zoom = 1 - 0.14 * Math.min(1, Math.abs(tour(vue.lacet)) * 2); // recule un peu : de biais, le musée est plus large
    aRedessiner = true;
    previent();
  }

  function lache(e: PointerEvent) {
    if (!prise) return;
    const aBouge = prise.bouge;
    prise = null;
    if (!aBouge) {
      const id = e.type === "pointerup" ? vise(e) : null;
      // Un clic sur la salle visitée la garde ; ailleurs dans le vide, on revient au musée.
      if (e.type === "pointerup") vaVoir(id);
    } else if (Math.abs(tour(vue.lacet)) < 0.22 && Math.abs(vue.tangage - ISO) < 0.22) {
      anime(DUREE_AIMANT);
    } else {
      previent();
    }
  }

  const quitte = () => survole(null);

  // Le navigateur peut reprendre la carte graphique (veille, onglet en fond) : on recharge tout à son retour.
  const perd = (e: Event) => e.preventDefault();
  const retrouve = () => {
    carte = chargeCarte(gl, modeles, pieces);
    aRedessiner = true;
  };

  const ecoute = new AbortController();
  const { signal } = ecoute;
  toile.addEventListener("pointerdown", appuie, { signal });
  toile.addEventListener("pointermove", bouge, { signal });
  toile.addEventListener("pointerup", lache, { signal });
  toile.addEventListener("pointercancel", lache, { signal });
  // `pointerout` et pas `pointerleave` : il passe avant React, qui peut allumer une salle depuis la liste.
  toile.addEventListener("pointerout", quitte, { signal });
  toile.addEventListener("webglcontextlost", perd, { signal });
  toile.addEventListener("webglcontextrestored", retrouve, { signal });
  // Musée hors de l'écran : on ne dessine plus, pour ménager la batterie.
  const veille = new IntersectionObserver(([{ isIntersecting }]) => (aLEcran = isIntersecting));
  veille.observe(toile);
  raf = requestAnimationFrame(image);

  return {
    /** Joue l'arrivée : les pièces se posent une à une pendant que le musée tourne. */
    arrivee() {
      vaVoir(null);
      anime(DUREE_ARRIVEE, true);
    },
    /** Remet le musée de face. */
    aligne: () => anime(DUREE_RETOUR),
    /** Teinte le sol d'une salle (`null` : aucune). */
    survole,
    /** S'approche d'une salle ; `null` : revient au musée entier. */
    vaVoir,
    /** Arrête tout et rend la mémoire ; on peut relancer un moteur sur le même canvas. */
    fin() {
      cancelAnimationFrame(raf);
      ecoute.abort();
      veille.disconnect();
      carte.libere();
    },
  };
}
