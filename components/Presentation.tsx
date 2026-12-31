import Image from "next/image";
import { getDictionary } from "@/lib/dictionary";

/*
 * La salle Accueil, sous le musée : qui je suis, avec mon portrait au mur.
 * Le bouton « Entrer dans la salle » descend ici (`lien` dans plan.ts) ;
 * `-scroll-mt-1` cache alors le trait du haut derrière celui de l'en-tête.
 */

export default async function Presentation() {
  const { presentation } = await getDictionary();

  return (
    <section
      id="accueil"
      className="-scroll-mt-1 grid gap-x-16 gap-y-10 border-t-[1.5px] border-ink px-6 py-12 lg:grid-cols-[minmax(0,1fr)_minmax(0,26rem)] lg:grid-rows-[auto_1fr] lg:px-12 lg:py-20"
    >
      <h2 className="m-0 -ml-1 font-serif text-[clamp(56px,17vw,76px)] leading-[0.9] font-normal tracking-[-0.03em] lg:text-[clamp(76px,8vw,114px)]">
        <span className="block">{presentation.titre}</span>
        <em className="mt-[0.1em] block text-accent">{presentation.titreFin}</em>
      </h2>

      {/* Le portrait dans son cadre, puis le cartel. Sur téléphone, il passe entre le titre et le texte. */}
      <figure className="m-0 flex w-full max-w-[26rem] flex-col items-start gap-5 lg:col-start-2 lg:row-span-2 lg:row-start-1">
        <div className="w-full border-[14px] border-facade bg-label p-5 lg:p-7">
          <Image
            src="/teo.jpg"
            alt={presentation.portrait}
            width={1200}
            height={1500}
            sizes="(width >= 56.25rem) 21rem, 85vw"
            className="block h-auto w-full bg-rose"
          />
        </div>
        <figcaption className="border border-ink bg-label px-4 pt-2.5 pb-3 text-[15px] leading-normal">
          <span className="block font-serif text-2xl leading-tight">Téo Ranzi</span>
          <span className="block text-ink-muted">{presentation.cartel}</span>
          <span className="block text-ink-muted">Aix-Marseille Université</span>
        </figcaption>
      </figure>

      <div className="flex max-w-[54ch] flex-col gap-5 text-lg leading-relaxed">
        <p className="m-0">{presentation.bio}</p>
        <p className="m-0">{presentation.travaux}</p>
        <p className="m-0">{presentation.reste}</p>
      </div>
    </section>
  );
}
