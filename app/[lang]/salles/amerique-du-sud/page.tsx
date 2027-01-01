import type { Metadata } from "next";
import Link from "next/link";
import Accrochage from "@/components/Accrochage";
import Footer from "@/components/Footer";
import Header from "@/components/Header";
import Recherche from "@/components/Recherche";
import { getDictionary, getLocale } from "@/lib/dictionary";
import { locales } from "@/lib/i18n";
import { photos } from "./photos";
import recherche from "./recherche.json";

/*
 * L'exposition temporaire : une salle obscure, de jour comme de nuit
 * (classe `obscure`, dans globals.css), et des photos au mur.
 */

const chemin = "/salles/amerique-du-sud";

export async function generateMetadata(): Promise<Metadata> {
  const [{ musee, expo }, locale] = await Promise.all([getDictionary(), getLocale()]);
  return {
    title: musee.salles.expo.nom,
    description: expo.texte,
    alternates: {
      canonical: `/${locale}${chemin}`,
      languages: Object.fromEntries(locales.map((l) => [l, `/${l}${chemin}`])),
    },
  };
}

export default async function AmeriqueDuSud() {
  const [{ musee, expo }, locale] = await Promise.all([getDictionary(), getLocale()]);
  const mois = new Intl.DateTimeFormat(locale, { month: "long", year: "numeric", timeZone: "UTC" });

  return (
    <div className="obscure min-h-svh bg-paper text-ink">
      <Header chemin={chemin} />
      <main className="px-6 pt-6 pb-20 lg:px-12 lg:pt-8 lg:pb-32">
        <Link href={`/${locale}`} className="inline-flex min-h-11 items-center text-[15px] text-ink-muted hover:text-accent">
          ← {musee.retour}
        </Link>

        <div className="mt-8 mb-16 flex flex-col gap-8 lg:mt-16 lg:mb-24 lg:flex-row lg:items-end lg:justify-between lg:gap-16">
          <h1 className="m-0 -ml-1 font-serif text-[clamp(52px,15vw,76px)] leading-[0.95] font-normal tracking-[-0.02em] lg:text-[clamp(76px,8.5vw,124px)]">
            {expo.titre}
            <em className="mt-[0.08em] block text-accent">{expo.titreFin}</em>
          </h1>
          <p className="m-0 max-w-[22rem] leading-relaxed text-ink-muted lg:pb-3">{expo.texte}</p>
        </div>

        <Recherche
          tailles={recherche.photos}
          exemples={recherche.exemples[locale]}
          text={{ ...expo.recherche, agrandir: expo.agrandir, fermer: expo.fermer }}
        />

        <Accrochage
          text={{ agrandir: expo.agrandir, fermer: expo.fermer, precedente: expo.precedente, suivante: expo.suivante }}
          photos={photos.map(({ id, date, ...photo }) => ({
            ...photo,
            ...expo.photos[id],
            date: mois.format(new Date(date)),
          }))}
        />
      </main>
      <Footer />
    </div>
  );
}
