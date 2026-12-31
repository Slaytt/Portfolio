import type { Metadata } from "next";
import { Instrument_Sans, Instrument_Serif } from "next/font/google";
import { getDictionary, getLocale } from "@/lib/dictionary";
import { scriptNuit } from "@/lib/heure";
import { locales } from "@/lib/i18n";
import "../globals.css";

// Texte courant : une sans sobre, comme les cartels d'un musée.
const instrumentSans = Instrument_Sans({
  variable: "--font-instrument-sans",
  subsets: ["latin"],
});

// Titres, noms des salles et étiquettes.
const instrumentSerif = Instrument_Serif({
  variable: "--font-instrument-serif",
  weight: "400",
  style: ["normal", "italic"],
  subsets: ["latin"],
});

// Les trois versions (/fr, /en, /es) sont générées au build.
export function generateStaticParams() {
  return locales.map((lang) => ({ lang }));
}

export async function generateMetadata(): Promise<Metadata> {
  const [dict, locale] = await Promise.all([getDictionary(), getLocale()]);
  return {
    metadataBase: new URL("https://teoranzi.dev"),
    title: {
      default: "Teo Ranzi",
      template: "%s · Teo Ranzi",
    },
    description: dict.meta.description,
    // Indique aux moteurs de recherche les autres langues de la même page.
    alternates: {
      canonical: `/${locale}`,
      languages: Object.fromEntries(locales.map((l) => [l, `/${l}`])),
    },
  };
}

export default async function RootLayout({ children }: LayoutProps<"/[lang]">) {
  return (
    <html
      lang={await getLocale()}
      className={`${instrumentSans.variable} ${instrumentSerif.variable} antialiased`}
      suppressHydrationWarning // `data-nuit` est posé par le script, avant React
    >
      <body className="font-sans">
        <script dangerouslySetInnerHTML={{ __html: scriptNuit }} />
        {children}
      </body>
    </html>
  );
}
