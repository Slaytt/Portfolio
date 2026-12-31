/*
 * Le moteur du musée : WebGL 1, sans dépendance et sans React.
 *
 * Il dessine les pièces en vue isométrique (faces, puis traits, puis vitres),
 * joue l'arrivée, fait tourner le musée quand on le tire et dit quelle salle
 * est sous le curseur. Il ne redessine que si quelque chose a changé.
 *
 * Repère du musée : x et y au sol, z vers le haut.
 */

import { CENTRE, TAILLE, type IdSalle, type Piece } from "./plan";

/*
 * Une pièce de public/musee50.json :
 *   v : sommets, 8 nombres chacun (position xyz, décalage 2D, ordre, teinte, face)
 *   i : triangles (indices dans v)
 *   l : traits, 14 nombres chacun (deux extrémités, puis ordre, teinte, épaisseur, face)
 * Le décalage 2D sert aux personnages et aux plantes, qui font toujours face à la caméra.
 */
export type Modeles = Record<string, { v: number[]; i: number[]; l: number[] }>;

type Options = {
  modeles: Modeles;
  pieces: Piece[];
  /** Boîte des étiquettes : le moteur la centre sur le musée et y écrit l'échelle (`--u`). */
  etiquettes: HTMLElement;
  /** Une salle est-elle cliquable ? (change le curseur) */
  cliquable: (id: IdSalle) => boolean;
  /** Appelé au clic sur une salle. */
  entre: (id: IdSalle) => void;
  /** Prévient quand le musée est de face (true) ou tourné (false). */
  surCalage: (cale: boolean) => void;
};

export type Moteur = ReturnType<typeof lancerMusee>;

// --- Réglages ---------------------------------------------------------------

const DUREE_ARRIVEE = 6400; // ms
const DUREE_RETOUR = 1400; // ms, bouton « Remettre en place »
const DUREE_AIMANT = 500; // ms, quand on lâche le musée presque de face
const DEPART = { lacet: -5.4, tangage: 0.3, zoom: 0.72 }; // la vue au début de l'arrivée

/** En dessous de cette largeur, le musée passe sous le titre. Même valeur que `--breakpoint-lg`. */
const LARGE = 900;

/** Inclinaison de la vue isométrique : les trois axes ont la même longueur à l'écran. */
const ISO = Math.asin(1 / Math.sqrt(3));
const RACCOURCI = Math.sqrt(2 / 3); // longueur d'un axe à l'écran dans cette vue

// --- Shaders ----------------------------------------------------------------

/*
 * Caméra : uR, uU, uV = droite, haut et direction de vue. Projection
 * orthographique : on projette sur ces trois axes, sans perspective.
 */
const COMMUN = `
  precision highp float;
  uniform vec3 uT, uC, uR, uU, uV;
  uniform vec2 uS, uO;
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
  const vec4 DEHORS = vec4(2., 2., 2., 1.);`;

const FACES_SOMMETS = `${COMMUN}
  attribute vec3 aP; attribute vec2 aB; attribute vec3 aK;
  varying float vC;
  void main() {
    vC = aK.y;
    gl_Position = dos(aK.z) ? DEHORS : ecran(monde(aP, aB), aK.x * .001);
  }`;

// Les teintes sont des mélanges entre le papier et l'accent : une seule couleur à changer.
const FACES_PIXELS = `
  precision highp float;
  varying float vC;
  uniform vec3 uA;       // accent
  uniform float uSurvol; // 1 si la salle est survolée
  uniform float uId;     // > 0 : on dessine le numéro de la pièce, pas sa couleur
  void main() {
    if (uId > 0.) { gl_FragColor = vec4(uId / 255., 0., 0., 1.); return; }
    vec3 papier = vec3(.984, .980, .965);
    if (vC > 9.5) { gl_FragColor = vec4(.988, .968, .925, 1.); return; } // tranche des murs, toits
    if (vC > 8.5) { gl_FragColor = vec4(uA * .36, 1.); return; }         // fenêtres
    if (vC > 6.5) { gl_FragColor = vec4(mix(papier, uA, vC < 7.5 ? .36 : .93), 1.); return; } // façades
    if (vC > 4.5) {                                                      // vitres et eau
      float a = vC < 5.5 ? .12 : .3;
      gl_FragColor = vec4(mix(papier, uA, vC < 5.5 ? 0. : .6) * a, a);
      return;
    }
    float m = vC < .5 ? 0. : vC < 1.5 ? .09 : vC < 2.5 ? .24 : vC < 3.5 ? 1. : .2 * uSurvol; // 4 = sol
    gl_FragColor = vec4(mix(papier, uA, m), 1.);
  }`;

// Un trait = un rectangle étiré à l'écran, pour garder la même épaisseur partout.
const TRAITS_SOMMETS = `${COMMUN}
  attribute vec3 aP, aQ; attribute vec2 aB, aD; attribute vec4 aK; attribute vec2 aE;
  uniform vec2 uPx; uniform float uW;
  varying float vC;
  void main() {
    vC = aK.y;
    if (dos(aK.w)) { gl_Position = DEHORS; return; }
    vec4 a = ecran(monde(aP, aB), aK.x * .001 + .012), b = ecran(monde(aQ, aD), aK.x * .001 + .012);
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
  uniform vec3 uA;
  void main() { gl_FragColor = vec4(vC < .5 ? vec3(.984, .980, .965) : vC > 8.5 ? uA * .42 : uA, 1.); }`;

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

  const maille = (nom: string) => {
    const { v, i: triangles, l } = modeles[nom];

    // Les vitres se dessinent en dernier, par transparence : on les met à la fin.
    const opaques: number[] = [];
    const vitres: number[] = [];
    for (let i = 0; i < triangles.length; i += 3) {
      const teinte = v[triangles[i] * 8 + 6];
      (teinte > 4.5 && teinte < 6.5 ? vitres : opaques).push(...triangles.slice(i, i + 3));
    }

    // Chaque trait devient 4 sommets (début/fin, gauche/droite) et 2 triangles.
    const n = l.length / 14;
    const sommets = new Float32Array(n * 4 * 16);
    const indices = new Uint32Array(n * 6);
    for (let i = 0; i < n; i++) {
      const trait = l.slice(i * 14, i * 14 + 14);
      for (let coin = 0; coin < 4; coin++) {
        sommets.set([...trait, coin >> 1, coin & 1 ? 1 : -1], (i * 4 + coin) * 16);
      }
      indices.set([0, 1, 2, 2, 1, 3].map((q) => q + i * 4), i * 6);
    }

    return {
      sommets: tampon(gl.ARRAY_BUFFER, new Float32Array(v)),
      triangles: tampon(gl.ELEMENT_ARRAY_BUFFER, new Uint32Array([...opaques, ...vitres])),
      opaques: opaques.length,
      vitres: vitres.length,
      traits: tampon(gl.ARRAY_BUFFER, sommets),
      trianglesTraits: tampon(gl.ELEMENT_ARRAY_BUFFER, indices),
      nTraits: indices.length,
    };
  };
  const mailles = Object.fromEntries([...new Set(pieces.map((p) => p.m))].map((nom) => [nom, maille(nom)]));

  // Une image d'un seul pixel, hors écran : on y dessine ce qui est sous le curseur.
  const texture = gl.createTexture();
  gl.bindTexture(gl.TEXTURE_2D, texture);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
  const profondeur = gl.createRenderbuffer();
  gl.bindRenderbuffer(gl.RENDERBUFFER, profondeur);
  gl.renderbufferStorage(gl.RENDERBUFFER, gl.DEPTH_COMPONENT16, 1, 1);
  const viseur = gl.createFramebuffer();
  gl.bindFramebuffer(gl.FRAMEBUFFER, viseur);
  gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, texture, 0);
  gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.RENDERBUFFER, profondeur);
  gl.bindFramebuffer(gl.FRAMEBUFFER, null);

  return {
    faces,
    traits,
    mailles,
    viseur,
    libere() {
      for (const lieu of [...Object.values(faces.a), ...Object.values(traits.a)]) gl.disableVertexAttribArray(lieu);
      tampons.forEach((b) => gl.deleteBuffer(b));
      gl.deleteProgram(faces.programme);
      gl.deleteProgram(traits.programme);
      gl.deleteFramebuffer(viseur);
      gl.deleteRenderbuffer(profondeur);
      gl.deleteTexture(texture);
    },
  };
}

// Où lire chaque attribut dans un sommet : [nom, combien de nombres, à partir duquel].
type Attribut = [nom: string, taille: number, debut: number];
const ATTRIBUTS_FACES: Attribut[] = [["aP", 3, 0], ["aB", 2, 3], ["aK", 3, 5]];
const ATTRIBUTS_TRAITS: Attribut[] = [
  ["aP", 3, 0], ["aB", 2, 3], ["aQ", 3, 5], ["aD", 2, 8], ["aK", 4, 10], ["aE", 2, 14],
];

// --- Le moteur --------------------------------------------------------------

/** Ramène un angle entre -π et π. */
const tour = (angle: number) => Math.atan2(Math.sin(angle), Math.cos(angle));
const borne = (x: number, min: number, max: number) => Math.max(min, Math.min(max, x));

/** Lance le musée dans `toile`. Renvoie `null` si le navigateur n'a pas WebGL. */
export function lancerMusee(toile: HTMLCanvasElement, options: Options) {
  const { modeles, pieces, etiquettes, cliquable, entre, surCalage } = options;
  const gl = toile.getContext("webgl", { antialias: true, alpha: true });
  if (!gl) return null;

  let carte = chargeCarte(gl, modeles, pieces);

  // L'accent vient du CSS : la couleur de texte du canvas (classe `text-accent`).
  const accent = getComputedStyle(toile).color.match(/[\d.]+/g)!.slice(0, 3).map((c) => Number(c) / 255);

  // L'état de la vue. `posees` : nombre de pièces déjà arrivées (Infinity = toutes).
  const vue = { lacet: 0, tangage: ISO, zoom: 1, posees: Infinity };
  let animation: { debut: number; duree: number; de: typeof vue; arrivee: boolean } | null = null;
  let prise: { x: number; y: number; lacet: number; tangage: number; bouge: boolean } | null = null;
  let survol: IdSalle | null = null;
  let aRedessiner = true;
  let cadre = { l: 0, h: 0, u: 1, x: 0.5, y: 0.5 };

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

  function camera() {
    const a = Math.PI / 4 + vue.lacet;
    const [s, c] = [Math.sin(a), Math.cos(a)];
    const [st, ct] = [Math.sin(vue.tangage), Math.cos(vue.tangage)];
    return { direction: [c * ct, s * ct, st], droite: [s, -c, 0], haut: [-c * st, -s * st, ct] };
  }

  /** Position d'une pièce : pendant l'arrivée, elle glisse vers sa place le long d'un axe. */
  function position(piece: Piece, rang: number) {
    const reste = (1 - borne(vue.posees - rang, 0, 1)) ** 3 * 60;
    const p = [...piece.p];
    if (rang > 0) p[(rang + 2) % 3] += reste; // tour à tour : par le haut, par x, par y
    return p;
  }

  function prepare({ programme, u }: Programme) {
    const { direction, droite, haut } = camera();
    const echelle = (cadre.u / RACCOURCI) * vue.zoom;
    gl!.useProgram(programme);
    gl!.uniform3fv(u.uC, CENTRE);
    gl!.uniform3fv(u.uR, droite);
    gl!.uniform3fv(u.uU, haut);
    gl!.uniform3fv(u.uV, direction);
    gl!.uniform3fv(u.uA, accent);
    gl!.uniform2f(u.uS, (echelle * 2) / cadre.l, (echelle * 2) / cadre.h);
    gl!.uniform2f(u.uO, cadre.x * 2 - 1, 1 - cadre.y * 2);
  }

  function branche({ a }: Programme, tampon: WebGLBuffer, attributs: Attribut[], pas: number) {
    gl!.bindBuffer(gl!.ARRAY_BUFFER, tampon);
    for (const [nom, taille, debut] of attributs) {
      gl!.enableVertexAttribArray(a[nom]);
      gl!.vertexAttribPointer(a[nom], taille, gl!.FLOAT, false, pas * 4, debut * 4);
    }
  }

  function dessineFaces(quoi: "opaques" | "vitres" | "numeros") {
    const { faces, mailles } = carte;
    prepare(faces);
    pieces.forEach((piece, rang) => {
      if (vue.posees <= rang) return;
      const maille = mailles[piece.m];
      const [nombre, debut] = quoi === "vitres" ? [maille.vitres, maille.opaques] : [maille.opaques, 0];
      if (!nombre) return;
      gl!.uniform3fv(faces.u.uT, position(piece, rang));
      gl!.uniform1f(faces.u.uId, quoi === "numeros" ? rang + 1 : 0);
      gl!.uniform1f(faces.u.uSurvol, piece.id && piece.id === survol ? 1 : 0);
      branche(faces, maille.sommets, ATTRIBUTS_FACES, 8);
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
      if (vue.posees <= rang) return;
      const maille = mailles[piece.m];
      gl!.uniform3fv(traits.u.uT, position(piece, rang));
      branche(traits, maille.traits, ATTRIBUTS_TRAITS, 16);
      gl!.bindBuffer(gl!.ELEMENT_ARRAY_BUFFER, maille.trianglesTraits);
      gl!.drawElements(gl!.TRIANGLES, maille.nTraits, gl!.UNSIGNED_INT, 0);
    });
  }

  function efface() {
    gl!.enable(gl!.DEPTH_TEST);
    gl!.depthFunc(gl!.LEQUAL);
    gl!.disable(gl!.BLEND);
    gl!.clearColor(0, 0, 0, 0);
    gl!.clear(gl!.COLOR_BUFFER_BIT | gl!.DEPTH_BUFFER_BIT);
  }

  function dessine() {
    mesure();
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
    const opacite = Math.max(0, 1 - ecart() * 14);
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
    gl!.bindFramebuffer(gl!.FRAMEBUFFER, carte.viseur);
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

  // --- Animations ---

  function anime(duree: number, arrivee = false) {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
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
  function image(t: number) {
    raf = requestAnimationFrame(image);
    avance(t);
    if (aRedessiner || toile.clientWidth !== cadre.l || toile.clientHeight !== cadre.h) {
      aRedessiner = false;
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
      toile.style.cursor = id && cliquable(id) ? "pointer" : "";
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
      if (id && cliquable(id)) entre(id);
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
  raf = requestAnimationFrame(image);

  return {
    /** Joue l'arrivée : les pièces se posent une à une pendant que le musée tourne. */
    arrivee: () => anime(DUREE_ARRIVEE, true),
    /** Remet le musée de face. */
    aligne: () => anime(DUREE_RETOUR),
    /** Teinte le sol d'une salle (`null` : aucune). */
    survole,
    /** Arrête tout et rend la mémoire ; on peut relancer un moteur sur le même canvas. */
    fin() {
      cancelAnimationFrame(raf);
      ecoute.abort();
      carte.libere();
    },
  };
}
