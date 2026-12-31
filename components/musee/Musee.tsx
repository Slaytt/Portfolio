"use client";

import Link from "next/link";
import { useEffect, useRef, useState, type ReactNode } from "react";
import type { Dictionary } from "@/dictionaries/fr";
import { estNuit, maintenant } from "@/lib/heure";
import type { Locale } from "@/lib/i18n";
import Cadran from "./Cadran";
import { lancerMusee, type Modeles, type Moteur } from "./moteur";
import { pieces, sallesOuvertes, type IdSalle } from "./plan";

/*
 * L'accueil : le titre et le musée 3D, puis la liste des salles. Entre les
 * deux vient `children` : la présentation, rendue par le serveur.
 *
 * La liste est du vrai HTML, rendu par le serveur : c'est elle que lisent les
 * lecteurs d'écran, les moteurs de recherche et les navigateurs sans WebGL.
 * La 3D (moteur.ts) vient par-dessus et ne passe pas par React à chaque image.
 */

const bouton = "min-h-11 border-[1.5px] border-ink px-4.5 text-[15px] font-medium";

/** 18.5 → « 18:30 », ou « 6:30 PM » en anglais. */
const enClair = (heure: number, locale: Locale) =>
  new Date(2000, 0, 1, 0, Math.round(heure * 60)).toLocaleTimeString(locale, { hour: "numeric", minute: "2-digit" });

type Props = { locale: Locale; text: Dictionary["musee"]; children?: ReactNode };

export default function Musee({ locale, text, children }: Props) {
  const toile = useRef<HTMLCanvasElement>(null);
  const etiquettes = useRef<HTMLDivElement>(null);
  const moteur = useRef<Moteur>(null);
  const [cale, setCale] = useState(true); // le musée est-il de face ?
  const [sans3D, setSans3D] = useState(false);
  const [visitee, setVisitee] = useState<IdSalle | null>(null); // la salle dont on s'est approché
  const [heure, setHeure] = useState<number | null>(null); // connue seulement chez le visiteur
  const heureChoisie = useRef(false); // a-t-il tourné le cadran ?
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
        heure: maintenant(),
        surVisite: setVisitee,
        surCalage: setCale,
      });
      if (!moteur.current) return setSans3D(true);
      moteur.current.arrivee();
      if (!heureChoisie.current) setHeure(maintenant());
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

  // La lumière suit l'horloge, tant que le visiteur n'a pas choisi son heure.
  useEffect(() => {
    const horloge = setInterval(() => {
      if (!heureChoisie.current) setHeure((h) => (h === null ? h : maintenant()));
    }, 60_000);
    return () => clearInterval(horloge);
  }, []);

  useEffect(() => {
    if (heure === null) return;
    document.documentElement.toggleAttribute("data-nuit", estNuit(heure));
    moteur.current?.regle(heure);
  }, [heure]);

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
              className="absolute inset-0 size-full cursor-grab touch-pan-y text-facade active:cursor-grabbing"
            />
            {/* Le moteur place cette boîte au centre du musée et y écrit `--u` (pixels par unité).
                Les noms sont déjà dans la liste : inutile de les lire deux fois. */}
            <div ref={etiquettes} aria-hidden="true" className="absolute opacity-0">
              {sallesOuvertes.map(({ id, etiquette: [x, y], bord, phraseEnHaut }) => (
                <button
                  key={id}
                  type="button"
                  tabIndex={-1}
                  onClick={() => moteur.current?.vaVoir(id)}
                  onPointerEnter={() => moteur.current?.survole(id)}
                  onPointerLeave={() => moteur.current?.survole(null)}
                  className={`group absolute cursor-pointer border border-ink bg-label px-2.5 pt-1 pb-1.5 font-serif text-lg leading-none whitespace-nowrap hover:z-1 hover:text-accent max-lg:hidden ${
                    bord === "droite" ? "-translate-x-full" : ""
                  }`}
                  style={{ left: `calc(var(--u) * ${x}px)`, top: `calc(var(--u) * ${y}px)` }}
                >
                  {text.salles[id].nom}
                  {/* La phrase de la salle, sous son nom, au survol. Fenêtre étroite : toujours vers la gauche, sinon elle sort de l’écran. */}
                  <span
                    className={`pointer-events-none absolute w-max border border-ink bg-label px-2.5 py-1.5 text-left font-sans text-sm leading-snug text-ink opacity-0 transition-opacity group-hover:opacity-100 ${phraseEnHaut ? "bottom-full mb-1.5" : "top-full mt-1.5 max-w-60 whitespace-normal"} ${
                      bord === "droite" ? "-right-px" : "-left-px max-xl:-right-px max-xl:left-auto"
                    }`}
                  >
                    {text.salles[id].texte}
                  </span>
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
          <div aria-live="polite" className="max-lg:pr-28 lg:max-w-[clamp(200px,22vw,300px)]">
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
            // Le cadran, plus haut que le bouton, remonte à côté du texte ; pas avec deux boutons empilés (téléphone).
            <div className={`flex w-full items-end justify-between gap-x-5 *:pointer-events-auto lg:-mt-18 ${salle?.lien ? "" : "-mt-14"}`}>
              <div className="flex flex-col items-start gap-2.5 lg:flex-row">
                {salle?.lien && (
                  <Link href={`/${locale}${salle.lien}`} className={`${bouton} inline-flex items-center bg-ink text-paper hover:bg-accent`}>
                    {text.entrer}
                  </Link>
                )}
                <button ref={retour} type="button" onClick={appuie} className={`${bouton} cursor-pointer bg-paper hover:bg-ink hover:text-paper`}>
                  {salle ? text.retour : cale ? text.revoir : text.aligner}
                </button>
              </div>
              {heure !== null && (
                <Cadran
                  heure={heure}
                  enClair={enClair(heure, locale)}
                  nom={text.heure}
                  surHeure={(h) => {
                    heureChoisie.current = true;
                    setHeure(h);
                  }}
                />
              )}
            </div>
          )}
        </div>
      </section>

      {children}

      <section id="salles" aria-label={text.liste} className="bg-rose px-6 py-10 lg:px-12 lg:py-14">
        <ul className="m-0 grid list-none grid-cols-1 gap-x-8 gap-y-3 p-0 sm:grid-cols-2 lg:grid-cols-4">
          {sallesOuvertes.map(({ id, lien }) => {
            const { nom, texte } = text.salles[id];
            return (
              <li
                key={id}
                className="relative border-t-[1.5px] border-accent pt-3.5 pr-3 pb-4.5"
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
                {/* Au-dessus du bouton étendu : mène droit à la salle, même sans 3D. */}
                {lien && (
                  <Link
                    href={`/${locale}${lien}`}
                    className="relative z-1 mt-1 inline-flex min-h-11 items-center text-[15px] underline underline-offset-4 hover:text-accent"
                  >
                    {text.entrer}
                  </Link>
                )}
              </li>
            );
          })}
        </ul>
      </section>
    </>
  );
}
