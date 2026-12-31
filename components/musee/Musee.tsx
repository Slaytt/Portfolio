"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import type { Dictionary } from "@/dictionaries/fr";
import type { Locale } from "@/lib/i18n";
import { lancerMusee, type Modeles, type Moteur } from "./moteur";
import { pieces, sallesOuvertes, type IdSalle } from "./plan";

/*
 * L'accueil : le titre et le musée 3D, puis la liste des salles.
 *
 * La liste est du vrai HTML, rendu par le serveur : c'est elle que lisent les
 * lecteurs d'écran, les moteurs de recherche et les navigateurs sans WebGL.
 * La 3D (moteur.ts) vient par-dessus et ne passe pas par React à chaque image.
 */

const bouton = "min-h-11 border-[1.5px] border-ink px-4.5 text-[15px] font-medium";

type Props = { locale: Locale; text: Dictionary["musee"] };

export default function Musee({ locale, text }: Props) {
  const toile = useRef<HTMLCanvasElement>(null);
  const etiquettes = useRef<HTMLDivElement>(null);
  const moteur = useRef<Moteur>(null);
  const [cale, setCale] = useState(true); // le musée est-il de face ?
  const [sans3D, setSans3D] = useState(false);
  const [visitee, setVisitee] = useState<IdSalle | null>(null); // la salle dont on s'est approché
  const haut = useRef<HTMLElement>(null);
  const retour = useRef<HTMLButtonElement>(null);
  const salle = sallesOuvertes.find(({ id }) => id === visitee);

  useEffect(() => {
    // Si le composant part avant la fin du téléchargement, `abort` annule tout.
    const depart = new AbortController();

    async function ouvre() {
      const reponse = await fetch("/musee50.json", { signal: depart.signal });
      if (!reponse.ok) throw new Error(`musee50.json : ${reponse.status}`);
      const modeles: Modeles = await reponse.json();
      if (depart.signal.aborted || !toile.current || !etiquettes.current) return;

      moteur.current = lancerMusee(toile.current, {
        modeles,
        pieces,
        etiquettes: etiquettes.current,
        surVisite: setVisitee,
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
      setVisitee(null);
    };
  }, []);

  // Échap : revenir au musée entier.
  useEffect(() => {
    if (!visitee) return;
    const touche = (e: KeyboardEvent) => e.key === "Escape" && moteur.current?.vaVoir(null);
    window.addEventListener("keydown", touche);
    return () => window.removeEventListener("keydown", touche);
  }, [visitee]);

  /** Le bouton sous le texte : quitter la salle, remettre le musée de face, ou rejouer l'arrivée. */
  function appuie() {
    if (visitee) moteur.current?.vaVoir(null);
    else if (cale) moteur.current?.arrivee();
    else moteur.current?.aligne();
  }

  /** Depuis la liste, plus bas : on remonte au musée pour voir la salle s'approcher. */
  function visiteDepuisListe(id: IdSalle) {
    moteur.current?.vaVoir(id);
    haut.current?.scrollIntoView({ block: "start" });
    retour.current?.focus({ preventScroll: true });
  }

  return (
    <>
      <section
        ref={haut}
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
              {sallesOuvertes.map(({ id, etiquette: [x, y], bord }) => (
                <button
                  key={id}
                  type="button"
                  tabIndex={-1}
                  onClick={() => moteur.current?.vaVoir(id)}
                  onPointerEnter={() => moteur.current?.survole(id)}
                  onPointerLeave={() => moteur.current?.survole(null)}
                  className={`absolute cursor-pointer border border-ink bg-label px-2.5 pt-1 pb-1.5 font-serif text-lg leading-none whitespace-nowrap hover:text-accent max-lg:hidden ${
                    bord === "droite" ? "-translate-x-full" : ""
                  }`}
                  style={{ left: `calc(var(--u) * ${x}px)`, top: `calc(var(--u) * ${y}px)` }}
                >
                  {text.salles[id].nom}
                </button>
              ))}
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
          {/* Le texte d'accueil, remplacé par celui de la salle pendant une visite. */}
          <div aria-live="polite" className="lg:max-w-[clamp(200px,22vw,300px)]">
            {salle ? (
              <div key={salle.id} className="apparait">
                <h2 className="m-0 font-serif text-[clamp(32px,3.2vw,44px)] leading-none font-normal">
                  {text.salles[salle.id].nom}
                </h2>
                <p className="m-0 mt-3 leading-normal">{text.salles[salle.id].texte}</p>
              </div>
            ) : (
              <p className={`m-0 leading-normal ${sans3D ? "" : "max-lg:hidden"}`}>{text.intro}</p>
            )}
          </div>
          {!sans3D && (
            <div className="pointer-events-auto flex flex-wrap gap-3">
              {salle?.lien && (
                <Link href={`/${locale}${salle.lien}`} className={`${bouton} inline-flex items-center bg-ink text-paper hover:bg-accent`}>
                  {text.entrer}
                </Link>
              )}
              <button ref={retour} type="button" onClick={appuie} className={`${bouton} cursor-pointer bg-paper hover:bg-ink hover:text-paper`}>
                {salle ? text.retour : cale ? text.revoir : text.aligner}
              </button>
            </div>
          )}
        </div>
      </section>

      <section id="salles" aria-label={text.liste} className="bg-rose px-6 py-10 lg:px-12 lg:py-14">
        <ul className="m-0 grid list-none grid-cols-1 gap-x-8 gap-y-3 p-0 sm:grid-cols-2 lg:grid-cols-4">
          {sallesOuvertes.map(({ id }) => {
            const { nom, texte } = text.salles[id];
            return (
              <li
                key={id}
                className="relative border-t-[1.5px] border-accent pt-3.5 pr-3 pb-4.5"
                onPointerEnter={() => moteur.current?.survole(id)}
                onPointerLeave={() => moteur.current?.survole(null)}
              >
                <h2 className="m-0 font-serif text-[28px] leading-[1.1] font-normal">
                  {sans3D ? (
                    nom
                  ) : (
                    // `after:inset-0` étend le bouton à toute la case.
                    <button
                      type="button"
                      onClick={() => visiteDepuisListe(id)}
                      className="cursor-pointer text-left after:absolute after:inset-0 hover:text-accent"
                    >
                      {nom}
                    </button>
                  )}
                </h2>
                <p className="m-0 mt-1 text-[15px] leading-[1.45] text-ink-muted">{texte}</p>
              </li>
            );
          })}
        </ul>
      </section>
    </>
  );
}
