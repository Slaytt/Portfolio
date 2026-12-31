/*
 * L'heure du musée, en heures décimales (18.5 = 18 h 30).
 * Elle commande la lumière de la 3D et le passage de la page en version nuit.
 */

export const LEVER = 7; // le soleil se lève
export const COUCHER = 19; // et se couche

export const estNuit = (heure: number) => heure < LEVER || heure >= COUCHER;

/** L'heure qu'il est chez le visiteur. */
export function maintenant() {
  const d = new Date();
  return d.getHours() + d.getMinutes() / 60;
}

/**
 * Le même calcul, à glisser dans le HTML : il passe avant le premier affichage,
 * pour qu'un visiteur du soir ne voie pas d'abord une page claire.
 */
export const scriptNuit = `(function(h){if(h<${LEVER}||h>=${COUCHER})document.documentElement.setAttribute("data-nuit","")})(new Date().getHours())`;
