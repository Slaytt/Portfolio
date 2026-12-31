import { getDictionary, getLocale } from "@/lib/dictionary";

/*
 * Le pied de page, qui sert aussi de section contact : qui je suis, et
 * comment m'écrire.
 */

const mail = "teo.ranzi@etu.univ-amu.fr";

export default async function Footer() {
  const [{ contact }, locale] = await Promise.all([getDictionary(), getLocale()]);
  const liens = [
    { href: "https://github.com/Slaytt", label: "GitHub ↗" },
    { href: "https://huggingface.co/slayt", label: "Hugging Face ↗" },
    {
      href: `https://scholar.google.com/citations?user=6-_Jk4sAAAAJ&hl=${locale}`,
      label: "Google Scholar ↗",
    },
  ];
  const souligne = "underline decoration-1 underline-offset-4 hover:decoration-[3px]";

  return (
    <footer
      id="contact"
      className="grid gap-x-8 gap-y-8 bg-brun px-6 py-10 text-label selection:bg-label selection:text-brun [&_:focus-visible]:outline-label lg:py-14 lg:grid-cols-2 lg:px-12"
    >
      <h2 className="m-0 font-serif text-[clamp(44px,5vw,64px)] leading-[0.95] font-normal tracking-[-0.02em]">
        {contact.titre}
        <br />
        <em>{contact.titreFin}</em>
      </h2>
      <div className="flex max-w-[56ch] flex-col items-start gap-4 leading-normal">
        <p className="m-0">{contact.bio}</p>
        <p className="m-0">{contact.texte}</p>
        <a href={`mailto:${mail}`} className={`${souligne} text-lg break-all`}>
          {mail}
        </a>
        <ul className="m-0 flex list-none flex-wrap gap-x-6 gap-y-2 p-0 text-[15px]">
          {liens.map(({ href, label }) => (
            <li key={href}>
              <a href={href} target="_blank" rel="noreferrer" className={souligne}>
                {label}
              </a>
            </li>
          ))}
        </ul>
      </div>
      <p className="m-0 text-[15px] lg:col-span-2">© 2026 Téo Ranzi, Aix-Marseille Université</p>
    </footer>
  );
}
