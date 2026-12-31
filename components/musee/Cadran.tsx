"use client";

import type { KeyboardEvent, PointerEvent } from "react";
import { COUCHER, LEVER, estNuit } from "@/lib/heure";

/*
 * Le cadran solaire qui règle l'heure du musée. Midi est en haut, minuit en bas :
 * le soleil fait le tour du bord, et le stylet projette son ombre à l'opposé.
 * On le tourne à la souris, au doigt ou avec les flèches du clavier.
 */

type Props = {
  heure: number;
  /** L'heure écrite, dans la langue de la page. */
  enClair: string;
  nom: string;
  surHeure: (heure: number) => void;
};

const PAS = 0.25; // un quart d'heure
const BORD = 41; // rayon où circulent le soleil et la lune ; le dessin va de -50 à 50

/** Un point du cadran : à cette heure-là, à cette distance du centre. */
function point(heure: number, rayon: number) {
  const angle = ((heure - 12) / 12) * Math.PI;
  return `${(Math.sin(angle) * rayon).toFixed(2)},${(-Math.cos(angle) * rayon).toFixed(2)}`;
}

/** Arrondit au quart d'heure, et repasse à 0 h après 24 h. */
const range = (heure: number) => (((Math.round(heure / PAS) * PAS) % 24) + 24) % 24;

export default function Cadran({ heure, enClair, nom, surHeure }: Props) {
  const nuit = estNuit(heure);
  // Courte à midi, longue quand le soleil est bas.
  const ombre = 12 + 19 * Math.min(1, Math.abs(heure - 12) / 5);

  function tourne(e: PointerEvent<HTMLDivElement>) {
    const bord = e.currentTarget.getBoundingClientRect();
    const x = e.clientX - bord.left - bord.width / 2;
    const y = e.clientY - bord.top - bord.height / 2;
    if (Math.hypot(x, y) < 8) return; // trop près du centre, la direction ne veut rien dire
    surHeure(range(12 + (Math.atan2(x, -y) / Math.PI) * 12));
  }

  function touche(e: KeyboardEvent) {
    const saut = { ArrowRight: PAS, ArrowUp: PAS, ArrowLeft: -PAS, ArrowDown: -PAS, PageUp: 1, PageDown: -1 }[e.key];
    if (!saut) return;
    e.preventDefault(); // sinon la page défile
    surHeure(range(heure + saut));
  }

  return (
    <div
      role="slider"
      tabIndex={0}
      aria-label={nom}
      aria-valuemin={0}
      aria-valuemax={24}
      aria-valuenow={heure}
      aria-valuetext={enClair}
      title={nom}
      onPointerDown={(e) => {
        if (e.button) return;
        e.currentTarget.setPointerCapture(e.pointerId);
        tourne(e);
      }}
      onPointerMove={(e) => e.currentTarget.hasPointerCapture(e.pointerId) && tourne(e)}
      onKeyDown={touche}
      className="size-24 shrink-0 cursor-grab touch-none rounded-full select-none active:cursor-grabbing lg:size-28"
    >
      <svg viewBox="-50 -50 100 100" aria-hidden="true" className="size-full overflow-visible">
        <circle r="49" className="fill-label stroke-ink" strokeWidth="1.3" />
        {/* La part de nuit, du coucher au lever. */}
        <path d={`M${point(COUCHER, 49)}A49,49 0 0 1 ${point(LEVER, 49)}L${point(LEVER, 33)}A33,33 0 0 0 ${point(COUCHER, 33)}Z`} className="fill-brun" />
        <circle r="33" className="fill-none stroke-ink" strokeWidth="0.8" />
        {/* Une graduation par heure, plus longue toutes les six heures. */}
        {Array.from({ length: 24 }, (_, h) => (
          <path key={h} d={`M${point(h, 33)}L${point(h, h % 6 ? 30.5 : 27)}`} className="stroke-ink" strokeWidth={h % 6 ? 0.7 : 1.3} />
        ))}

        <text y="-9" textAnchor="middle" className="fill-ink font-serif text-[13px]">
          {enClair}
        </text>

        {/* Le stylet et son ombre, qui n'existe que le jour. */}
        {!nuit && (
          <path d={`M${point(heure + 6, 3)}L${point(heure + 12, ombre)}L${point(heure - 6, 3)}Z`} className="fill-accent" opacity="0.6" />
        )}
        <path d="M-4.5,3L0,-6L4.5,3Z" className="fill-accent stroke-ink" strokeWidth="0.8" strokeLinejoin="round" />

        <g transform={`translate(${point(heure, BORD)})`}>
          {nuit ? (
            <path d="M2.2,-6.6A6.8,6.8 0 1 0 6.6,2.2A5.4,5.4 0 0 1 2.2,-6.6Z" className="fill-creme" />
          ) : (
            <>
              <circle r="4.2" className="fill-accent" />
              {Array.from({ length: 8 }, (_, i) => (
                <path key={i} d={`M${point(i * 3, 5.4)}L${point(i * 3, 7.4)}`} className="stroke-accent" strokeWidth="1.2" />
              ))}
            </>
          )}
        </g>
      </svg>
    </div>
  );
}
