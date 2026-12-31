"use client";

import Image, { type StaticImageData } from "next/image";
import { useEffect, useRef, useState } from "react";

/*
 * Des photos au mur, chacune avec son cartel. Cliquer une photo l'agrandit
 * dans une <dialog> : le navigateur y gère lui-même Échap et le clavier.
 * Flèches ou glissement du doigt pour passer de l'une à l'autre.
 */

type Photo = {
  image: StaticImageData;
  description: string;
  lieu: string; // "" : pas affiché
  date: string;
  reglages: string;
  mur: string;
};

type Props = {
  photos: Photo[];
  text: { agrandir: string; fermer: string; precedente: string; suivante: string };
};

const numero = (rang: number) => String(rang + 1).padStart(2, "0");
const bouton = "inline-flex min-h-11 min-w-11 cursor-pointer items-center justify-center hover:text-accent";

export default function Accrochage({ photos, text }: Props) {
  const fenetre = useRef<HTMLDialogElement>(null);
  const doigt = useRef<number | null>(null); // où le doigt s'est posé
  const [rang, setRang] = useState(0);
  const [ouverte, setOuverte] = useState(false);
  const photo = photos[rang];

  // Next garde la page en mémoire quand on la quitte : ne pas la laisser agrandie.
  useEffect(() => {
    const dialogue = fenetre.current;
    return () => dialogue?.close();
  }, []);

  function agrandit(i: number) {
    setRang(i);
    setOuverte(true);
    fenetre.current?.showModal();
  }

  const avance = (pas: number) => setRang((r) => (r + pas + photos.length) % photos.length);

  return (
    <>
      <div className="grid gap-x-10 gap-y-16 lg:grid-cols-12 lg:items-start lg:gap-y-28">
        {photos.map(({ image, description, lieu, date, reglages, mur }, i) => (
          <figure key={image.src} className={`m-0 flex flex-col gap-4 ${mur}`}>
            <button type="button" onClick={() => agrandit(i)} aria-label={`${text.agrandir} : ${description}`} className="cursor-zoom-in">
              <Image
                src={image}
                alt={description}
                placeholder="blur"
                loading={i === 0 ? "eager" : "lazy"}
                sizes="(width >= 56.25rem) 60vw, 100vw"
                className="h-auto w-full shadow-[0_30px_80px_rgb(0_0_0/0.55)]"
              />
            </button>
            <figcaption className="text-sm leading-normal text-ink-muted">
              <span className="text-accent">{numero(i)}</span>
              {lieu && <span className="block font-serif text-[22px] leading-tight text-ink">{lieu}</span>}
              <span className="block first-letter:uppercase">{date}</span>
              <span className="block text-[13px]">{reglages}</span>
            </figcaption>
          </figure>
        ))}
      </div>

      <dialog
        ref={fenetre}
        aria-label={photo.description}
        onClose={() => setOuverte(false)}
        onKeyDown={(e) => {
          if (e.key === "ArrowRight") avance(1);
          if (e.key === "ArrowLeft") avance(-1);
        }}
        onTouchStart={(e) => {
          doigt.current = e.touches.length === 1 ? e.touches[0].clientX : null; // à deux doigts, on zoome
        }}
        onTouchEnd={(e) => {
          if (doigt.current === null) return;
          const ecart = e.changedTouches[0].clientX - doigt.current;
          doigt.current = null;
          if (Math.abs(ecart) > 50) avance(ecart < 0 ? 1 : -1);
        }}
        className="h-dvh max-h-none w-dvw max-w-none flex-col bg-paper text-ink open:flex"
      >
        <div className="relative min-h-0 flex-1" onClick={() => fenetre.current?.close()}>
          {ouverte && (
            <Image
              key={photo.image.src}
              src={photo.image}
              alt={photo.description}
              placeholder="blur"
              fill
              loading="eager"
              sizes="100vw"
              className="cursor-zoom-out object-contain lg:p-6"
            />
          )}
        </div>
        <div className="flex items-center justify-between gap-4 px-6 py-3 text-[15px] lg:px-12">
          <p aria-live="polite" className="m-0 text-ink-muted">
            <span className="text-accent">{numero(rang)}</span> / {photos.length}
            <span className="ml-4 max-sm:hidden">{[photo.lieu, photo.date].filter(Boolean).join(", ")}</span>
          </p>
          <div className="flex gap-2">
            <button type="button" onClick={() => avance(-1)} aria-label={text.precedente} className={bouton}>
              ←
            </button>
            <button type="button" onClick={() => avance(1)} aria-label={text.suivante} className={bouton}>
              →
            </button>
            <button type="button" onClick={() => fenetre.current?.close()} className={`${bouton} ml-2`}>
              {text.fermer}
            </button>
          </div>
        </div>
      </dialog>
    </>
  );
}
