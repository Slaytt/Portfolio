"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import type { Dictionary } from "@/dictionaries/fr";
import type { Locale } from "@/lib/i18n";
import { lancerMusee, type Modeles, type Moteur } from "./moteur";
import { pieces, sallesOuvertes, type IdSalle, type Salle } from "./plan";

/*
 * L'accueil : le titre et le musée 3D, puis la liste des salles.
 *
 * La liste est du vrai HTML, rendu par le serveur : c'est elle que lisent les
 * lecteurs d'écran, les moteurs de recherche et les navigateurs sans WebGL.
 * La 3D (moteur.ts) vient par-dessus et ne passe pas par React à chaque image.
 */

type Props = { locale: Locale; text: Dictionary["musee"] };

export default function Musee({ locale, text }: Props) {
  const toile = useRef<HTMLCanvasElement>(null);
  const etiquettes = useRef<HTMLDivElement>(null);
  const moteur = useRef<Moteur>(null);
  const [cale, setCale] = useState(true); // le musée est-il de face ?
  const [sans3D, setSans3D] = useState(false);
  const router = useRouter();

  const adresse = (salle: Salle) => salle.lien && `/${locale}${salle.lien}`;

  useEffect(() => {
    // Si le composant part avant la fin du téléchargement, `abort` annule tout.
    const depart = new AbortController();

    async function ouvre() {
      const reponse = await fetch("/musee50.json", { signal: depart.signal });
      if (!reponse.ok) throw new Error(`musee50.json : ${reponse.status}`);
      const modeles: Modeles = await reponse.json();
      if (depart.signal.aborted || !toile.current || !etiquettes.current) return;

      const lien = (id: IdSalle) => sallesOuvertes.find((salle) => salle.id === id)?.lien;
      moteur.current = lancerMusee(toile.current, {
        modeles,
        pieces,
        etiquettes: etiquettes.current,
        cliquable: (id) => Boolean(lien(id)),
        entre: (id) => router.push(`/${locale}${lien(id)}`),
        surCalage: setCale,
      });
      if (moteur.current) moteur.current.arrivee();
      else setSans3D(true);
    }

    ouvre().catch((erreur) => {
      if (depart.signal.aborted) return;
      console.error(erreur);
      setSans3D(true);
    });

    return () => {
      depart.abort();
      moteur.current?.fin();
      moteur.current = null;
    };
  }, [locale, router]);

  return (
    <>
      <section
        className={`relative flex flex-col justify-between gap-8 overflow-hidden px-6 pt-8 pb-10 lg:px-12 lg:pt-10 ${
          sans3D ? "" : "h-[calc(100svh-4.6rem)] max-h-[1100px] min-h-[620px]"
        }`}
      >
        {!sans3D && (
          <>
            <canvas
              ref={toile}
              role="img"
              aria-label={text.canvas}
              className="absolute inset-0 size-full cursor-grab touch-pan-y text-accent active:cursor-grabbing"
            />
            {/* Le moteur place cette boîte au centre du musée et y écrit `--u` (pixels par unité).
                Les noms sont déjà dans la liste : inutile de les lire deux fois. */}
            <div ref={etiquettes} aria-hidden="true" className="absolute opacity-0">
              {sallesOuvertes.map((salle) => {
                const href = adresse(salle);
                const props = {
                  className: `absolute border border-ink bg-label px-2.5 pt-1 pb-1.5 font-serif text-lg leading-none whitespace-nowrap max-lg:hidden ${
                    salle.bord === "droite" ? "-translate-x-full" : ""
                  }`,
                  style: {
                    left: `calc(var(--u) * ${salle.etiquette[0]}px)`,
                    top: `calc(var(--u) * ${salle.etiquette[1]}px)`,
                  },
                };
                const { nom } = text.salles[salle.id];
                return href ? (
                  <Link key={salle.id} href={href} tabIndex={-1} {...props}>
                    {nom}
                  </Link>
                ) : (
                  <span key={salle.id} {...props}>
                    {nom}
                  </span>
                );
              })}
            </div>
          </>
        )}

        {/* `pointer-events-none` : on peut attraper le musée à travers le texte. */}
        <h1 className="pointer-events-none relative m-0 -ml-1 font-serif text-[clamp(56px,19vw,76px)] leading-[0.86] font-normal tracking-[-0.03em] lg:text-[clamp(76px,8vw,114px)]">
          {text.titre.avant && <span className="block">{text.titre.avant}</span>}
          <em className="block text-accent">{text.titre.italique}</em>
          {text.titre.apres && <span className="block">{text.titre.apres}</span>}
        </h1>

        <div className="pointer-events-none relative flex flex-col items-start gap-5">
          <p className={`m-0 max-w-[clamp(200px,22vw,300px)] leading-normal ${sans3D ? "" : "max-lg:hidden"}`}>{text.intro}</p>
          {!sans3D && (
            <button
              type="button"
              onClick={() => (cale ? moteur.current?.arrivee() : moteur.current?.aligne())}
              className="pointer-events-auto min-h-11 cursor-pointer border-[1.5px] border-ink bg-paper px-4.5 text-[15px] font-medium hover:bg-ink hover:text-paper"
            >
              {cale ? text.revoir : text.aligner}
            </button>
          )}
        </div>
      </section>

      <section id="salles" aria-label={text.liste} className="bg-rose px-6 py-10 lg:px-12 lg:py-14">
        <ul className="m-0 grid list-none grid-cols-1 gap-x-8 gap-y-3 p-0 sm:grid-cols-2 lg:grid-cols-4">
          {sallesOuvertes.map((salle) => {
            const href = adresse(salle);
            const { nom, texte } = text.salles[salle.id];
            const contenu = (
              <>
                <h2 className="m-0 font-serif text-[28px] leading-[1.1] font-normal">{nom}</h2>
                <p className="m-0 mt-1 text-[15px] leading-[1.45] text-ink-muted">{texte}</p>
              </>
            );
            return (
              <li
                key={salle.id}
                className="border-t-[1.5px] border-accent pt-3.5 pr-3 pb-4.5"
                onPointerEnter={() => moteur.current?.survole(salle.id)}
                onPointerLeave={() => moteur.current?.survole(null)}
              >
                {href ? (
                  <Link href={href} className="block hover:text-accent">
                    {contenu}
                  </Link>
                ) : (
                  contenu
                )}
              </li>
            );
          })}
        </ul>
      </section>
    </>
  );
}
