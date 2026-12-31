/*
 * Le plan du musée : quelles salles existent, où va leur étiquette, et
 * comment les pièces s'empilent. C'est le fichier à modifier au quotidien.
 * Les noms et les textes des salles sont dans les dictionnaires (trois langues).
 */

import type { Dictionary } from "@/dictionaries/fr";

export type IdSalle = keyof Dictionary["musee"]["salles"];

export type Salle = {
  id: IdSalle;
  /** Nom de la pièce dans public/musee50.json. */
  modele: string;
  /** Place de l'étiquette, en unités du musée depuis son centre (x vers la droite, y vers le bas). */
  etiquette: [x: number, y: number];
  /** Bord de l'étiquette posé sur ce point : le texte s'étend de l'autre côté, quelle que soit la langue. */
  bord: "gauche" | "droite";
  /** Au survol, la phrase s'affiche au-dessus du nom, sur une ligne (quand une autre étiquette est juste dessous). */
  phraseEnHaut?: boolean;
  /** Page de la salle, sans la langue (ex. "/salles/calcul"), ou partie de l'accueil ("#accueil"). Sans lien, pas de bouton « Entrer ». */
  lien?: string;
  /** Salle fermée : murs pleins dans la 3D, absente des étiquettes et de la liste. */
  fermee?: boolean;
};

/*
 * Cliquer une salle s'en approche. Quand sa page existe, ajouter `lien` : un
 * bouton « Entrer » apparaît pendant la visite. L'exposition temporaire garde toujours la même place ;
 * entre deux expos, mettre `modele: "vide"` (accrochage en cours).
 */
/** Le jardin au pied du musée. `false` : le musée flotte, un peu plus grand à l'écran. */
const JARDIN = true;

const SALLES: Salle[] = [
  { id: "expo", modele: "expo", etiquette: [13.9, -27.6], bord: "droite", phraseEnHaut: true, lien: "/salles/amerique-du-sud" },
  { id: "calcul", modele: "calc", etiquette: [-14.7, -28.4], bord: "gauche" },
  { id: "atelier", modele: "atel", etiquette: [2.3, -21.8], bord: "droite" },
  { id: "machines", modele: "mach", etiquette: [19.7, 7.5], bord: "gauche" },
  { id: "reserves", modele: "res", etiquette: [-33.5, -7], bord: "droite" },
  { id: "accueil", modele: "hall", etiquette: JARDIN ? [-19.5, 32.6] : [-18.2, 27.3], bord: "droite", lien: "#accueil" },
  { id: "langage", modele: "lang", etiquette: [-30.1, 13.6], bord: "droite" },
  { id: "bioacoustique", modele: "bio", etiquette: [-30.1, 2.9], bord: "droite" },
];

export const sallesOuvertes = SALLES.filter((salle) => !salle.fermee).map(
  // Avec le jardin, le centre de l'image descend : les étiquettes remontent d'autant.
  ({ etiquette: [x, y], ...salle }): Salle => ({ ...salle, etiquette: [x, JARDIN ? y - 3.55 : y] }),
);

/**
 * Une pièce posée dans le musée : un modèle, une position, et la salle qu'elle représente.
 * `dedans` : salle ouverte ou escalier intérieur, donc éclairé par une lampe la nuit.
 */
export type Piece = { id?: IdSalle; m: string; p: [number, number, number]; dedans?: boolean };

/*
 * L'empilement, dans l'ordre où les pièces se posent à l'arrivée. Ces lignes
 * viennent du générateur Python (dossier generateur/), d'où les noms courts :
 *   m : modèle · f : modèle de la salle fermée · p : position ·
 *   entre : escalier, présent seulement si toutes ces salles sont ouvertes.
 */
const EMPILEMENT: (Piece & { f?: string; entre?: IdSalle[]; dehors?: boolean })[] = [
  ...(JARDIN ? [{ m: "jardin", p: [-6, -4, 0] } satisfies Piece] : []),
  { id: "accueil", m: "hall", f: "f_hall", p: [0, 0, 0] },
  { m: "m4", p: [-4, -4, 7] },
  { m: "m1", p: [12, -8, 7] },
  { m: "m2", p: [0, 16, 7] },
  { id: "langage", m: "lang", f: "f_lang", p: [0, 16, 10.5] },
  { id: "machines", m: "mach", f: "f_mach", p: [8, -12, 14] },
  { m: "m5", p: [-16, 4, 17.5] },
  { m: "m6", p: [-8, -4, 17.5] },
  { id: "bioacoustique", m: "bio", f: "f_bio", p: [-4, 12, 17.5] },
  { id: "atelier", m: "atel", f: "f_atel", p: [4, -8, 24.5] },
  { id: "reserves", m: "res", f: "f_res", p: [-8, 16, 24.5] },
  { m: "m11", p: [-12, 8, 24.5] },
  { id: "calcul", m: "calc", f: "f_calc", p: [-12, 8, 35] },
  { id: "expo", m: "expo", f: "f_expo", p: [12, -12, 31.5] },
  { m: "e6", p: [4, 4, 0], entre: ["accueil"] },
  { m: "e0", p: [12, 12, 14], entre: ["bioacoustique"], dehors: true },
  { m: "e5", p: [0, -4, 17.5] },
  { m: "e2", p: [-4, 4, 24.5] },
  { m: "e1", p: [4, 20, 17.5], entre: ["bioacoustique", "reserves"] },
  { m: "e4", p: [4, -4, 24.5], entre: ["atelier", "expo"] },
  ...(JARDIN ? [{ m: "cascade", p: [12, -8, 7] } satisfies Piece] : []),
];

const ouverte = (id: IdSalle) => sallesOuvertes.find((salle) => salle.id === id);

/** Les pièces à dessiner, en remplaçant les salles fermées par leur version murée. */
export const pieces: Piece[] = EMPILEMENT.filter((piece) => piece.entre?.every(ouverte) ?? true).map(
  ({ id, m, f, p, entre, dehors }) => {
    const salle = id && ouverte(id);
    return salle ? { id, m: salle.modele, p, dedans: true } : { m: f ?? m, p, dedans: Boolean(entre) && !dehors };
  },
);

/** Le point que vise la caméra, et la taille du musée vu de face (en unités). */
export const CENTRE: [number, number, number] = [10.9925, 4.9925, JARDIN ? 17.45 : 21];
export const TAILLE = { largeur: 65.82, hauteur: JARDIN ? 69.1 : 62 };
