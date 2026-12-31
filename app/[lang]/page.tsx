import Footer from "@/components/Footer";
import Header from "@/components/Header";
import Presentation from "@/components/Presentation";
import Musee from "@/components/musee/Musee";
import { getDictionary, getLocale } from "@/lib/dictionary";

export default async function Home() {
  const [dict, locale] = await Promise.all([getDictionary(), getLocale()]);

  return (
    <>
      <Header />
      <main>
        <Musee locale={locale} text={dict.musee}>
          <Presentation />
        </Musee>
      </main>
      <Footer />
    </>
  );
}
