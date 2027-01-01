"use client";

import Image from "next/image";
import { useEffect, useRef, useState } from "react";

/*
 * Chercher une photo avec des mots. Les exemples sont calculés d'avance
 * (recherche.json) ; une phrase libre est envoyée au modèle par
 * le relais app/api/recherche/route.ts.
 */

const liens = [
  { href: "https://github.com/Slaytt/Model_Clips_vlm_photos", label: "GitHub ↗" },
  { href: "https://huggingface.co/spaces/slayt/recherche-photos", label: "Hugging Face ↗" },
];

type Props = {
  tailles: Record<string, number[]>; // nom de la photo : [largeur, hauteur]
  exemples: Record<string, string[]>; // phrase : photos, de la plus proche à la moins proche
  text: {
    titre: string;
    texte: string;
    champ: string;
    chercher: string;
    essayer: string;
    attente: string;
    erreur: string;
    resultats: string;
    resultat: string;
    effacer: string;
    agrandir: string;
    fermer: string;
  };
};

export default function Recherche({ tailles, exemples, text }: Props) {
  const fenetre = useRef<HTMLDialogElement>(null);
  const demande = useRef<AbortController | null>(null); // la recherche en cours, à annuler si une autre part
  const [phrase, setPhrase] = useState("");
  const [trouvees, setTrouvees] = useState<{ phrase: string; noms: string[] } | null>(null);
  const [etat, setEtat] = useState<"" | "attente" | "erreur">("");
  const [grande, setGrande] = useState<string | null>(null);

  // Next garde la page en mémoire quand on la quitte : ne rien laisser ouvert.
  useEffect(() => {
    const dialogue = fenetre.current;
    return () => {
      dialogue?.close();
      demande.current?.abort();
    };
  }, []);

  async function cherche(voulue: string) {
    const q = voulue.trim();
    demande.current?.abort();
    if (!q) return;
    if (Object.hasOwn(exemples, q)) {
      setTrouvees({ phrase: q, noms: exemples[q] });
      setEtat("");
      return;
    }
    const controle = new AbortController();
    demande.current = controle;
    const delai = setTimeout(() => controle.abort("delai"), 60_000); // le modèle peut mettre du temps à se réveiller
    setEtat("attente");
    try {
      const reponse = await fetch(`/api/recherche?q=${encodeURIComponent(q)}`, { signal: controle.signal });
      if (!reponse.ok) throw new Error(String(reponse.status));
      const noms: string[] = await reponse.json();
      if (controle.signal.aborted) return;
      setTrouvees({ phrase: q, noms: noms.filter((nom) => Object.hasOwn(tailles, nom)) });
      setEtat("");
    } catch {
      // Annulée par une recherche plus récente : c'est elle qui décide de l'affichage.
      if (demande.current === controle && (!controle.signal.aborted || controle.signal.reason === "delai")) setEtat("erreur");
    } finally {
      clearTimeout(delai);
    }
  }

  function efface() {
    demande.current?.abort();
    setPhrase("");
    setTrouvees(null);
    setEtat("");
  }

  const rang = (nom: string) => `${text.resultat} ${(trouvees?.noms.indexOf(nom) ?? 0) + 1} : ${trouvees?.phrase}`;

  return (
    <section aria-labelledby="recherche" className="mb-20 border-y border-ink-muted/40 py-8 lg:mb-32 lg:py-10">
      <div className="grid gap-x-16 gap-y-6 lg:grid-cols-12">
        <div className="lg:col-span-5">
          <h2 id="recherche" className="m-0 font-serif text-[32px] leading-tight font-normal">
            {text.titre}
          </h2>
          <p className="mt-3 mb-0 text-[15px] leading-relaxed text-ink-muted">{text.texte}</p>
          <p className="mt-2 mb-0 flex gap-5 text-[15px]">
            {liens.map(({ href, label }) => (
              <a key={href} href={href} target="_blank" rel="noreferrer" className="inline-flex min-h-11 items-center hover:text-accent">
                {label}
              </a>
            ))}
          </p>
        </div>

        <div className="lg:col-span-7">
          <form
            role="search"
            onSubmit={(e) => {
              e.preventDefault();
              cherche(phrase);
            }}
            className="flex items-end gap-4 border-b border-ink focus-within:border-accent"
          >
            <input
              type="search"
              value={phrase}
              onChange={(e) => setPhrase(e.target.value)}
              aria-label={text.titre}
              placeholder={text.champ}
              maxLength={200}
              enterKeyHint="search"
              className="min-h-12 min-w-0 flex-1 bg-transparent font-serif text-[22px] text-ink outline-none placeholder:text-ink-muted"
            />
            <button type="submit" className="min-h-12 cursor-pointer text-[15px] hover:text-accent">
              {text.chercher}
            </button>
          </form>
          <div className="mt-3 flex flex-wrap items-center gap-x-5 text-[15px]">
            <span className="text-ink-muted">{text.essayer}</span>
            {Object.keys(exemples).map((q) => (
              <button
                key={q}
                type="button"
                aria-pressed={trouvees?.phrase === q}
                onClick={() => {
                  setPhrase(q);
                  cherche(q);
                }}
                className="min-h-11 cursor-pointer underline decoration-ink-muted/50 underline-offset-4 hover:text-accent aria-pressed:text-accent"
              >
                {q}
              </button>
            ))}
          </div>
        </div>
      </div>

      <div className="mt-4 flex flex-wrap items-center gap-x-5 text-[15px]">
        <p role="status" className="m-0 text-ink-muted">
          {etat ? text[etat] : trouvees && `${text.resultats} « ${trouvees.phrase} »`}
        </p>
        {(trouvees || etat) && (
          <button type="button" onClick={efface} className="min-h-11 cursor-pointer hover:text-accent">
            {text.effacer}
          </button>
        )}
      </div>

      {trouvees && (
        <ol className={`m-0 mt-2 grid list-none grid-cols-2 gap-3 p-0 sm:grid-cols-3 lg:grid-cols-6 ${etat ? "opacity-40" : ""}`}>
          {trouvees.noms.map((nom) => (
            <li key={nom}>
              <button
                type="button"
                aria-label={`${text.agrandir}, ${rang(nom)}`}
                onClick={() => {
                  setGrande(nom);
                  fenetre.current?.showModal();
                }}
                className="block w-full cursor-zoom-in"
              >
                <Image
                  src={`/recherche/${nom}.webp`}
                  alt=""
                  width={tailles[nom][0]}
                  height={tailles[nom][1]}
                  sizes="(width >= 56.25rem) 16vw, (width >= 40rem) 33vw, 50vw"
                  className="aspect-square w-full bg-label object-cover"
                />
              </button>
            </li>
          ))}
        </ol>
      )}

      <dialog
        ref={fenetre}
        aria-label={grande ? rang(grande) : text.agrandir}
        onClose={() => setGrande(null)}
        className="h-dvh max-h-none w-dvw max-w-none flex-col bg-paper text-ink open:flex"
      >
        <div className="relative min-h-0 flex-1" onClick={() => fenetre.current?.close()}>
          {grande && (
            <Image src={`/recherche/${grande}.webp`} alt={rang(grande)} fill sizes="100vw" className="cursor-zoom-out object-contain lg:p-6" />
          )}
        </div>
        <div className="flex justify-end px-6 py-3 text-[15px] lg:px-12">
          <button type="button" onClick={() => fenetre.current?.close()} className="min-h-11 cursor-pointer hover:text-accent">
            {text.fermer}
          </button>
        </div>
      </dialog>
    </section>
  );
}
