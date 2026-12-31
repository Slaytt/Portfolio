import { getDictionary, getLocale } from "@/lib/dictionary";
import { localeNames, locales } from "@/lib/i18n";

/*
 * L'en-tête : le nom, les deux ancres de l'accueil et le choix de la langue
 * (de simples liens vers /fr, /en, /es). Il reste en haut quand on défile,
 * et la page passe derrière.
 */

export default async function Header() {
  const [dict, current] = await Promise.all([getDictionary(), getLocale()]);
  const liens = [
    { href: "#salles", label: dict.header.salles },
    { href: "#contact", label: dict.header.contact },
  ];
  const lien = "inline-flex min-h-11 items-center hover:text-accent";

  return (
    <header className="sticky top-0 z-10 bg-paper flex flex-wrap items-center justify-between gap-x-7 border-b-[1.5px] border-ink px-6 py-3 text-[15px] lg:px-12">
      <a href={`/${current}`} className={`${lien} text-sm font-semibold tracking-[0.18em] uppercase`}>
        Téo Ranzi
        <span className="ml-2 font-normal tracking-normal text-ink-muted normal-case">[{dict.header.portfolio}]</span>
      </a>
      <div className="flex flex-wrap items-center gap-x-5 lg:gap-x-7">
        <nav aria-label={dict.header.nav}>
          <ul className="m-0 flex list-none gap-5 p-0 lg:gap-7">
            {liens.map(({ href, label }) => (
              <li key={href}>
                <a href={href} className={lien}>
                  {label}
                </a>
              </li>
            ))}
          </ul>
        </nav>
        <nav aria-label={dict.header.languages}>
          <ul className="m-0 flex list-none p-0 text-ink-muted uppercase">
            {locales.map((locale) => (
              <li key={locale} className="not-first:before:content-['·']">
                <a
                  href={`/${locale}`}
                  hrefLang={locale}
                  lang={locale}
                  title={localeNames[locale]}
                  aria-current={locale === current ? "page" : undefined}
                  className={`${lien} px-1.5 aria-[current=page]:font-semibold aria-[current=page]:text-ink`}
                >
                  {locale}
                </a>
              </li>
            ))}
          </ul>
        </nav>
      </div>
    </header>
  );
}
