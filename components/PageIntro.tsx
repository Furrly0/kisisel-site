import { getDictionary, upper, type Locale } from "@/lib/i18n";
import { pages, type PageKey } from "@/lib/routes";
import { SceneSlate } from "./SceneSlate";

/** Temel sayfa açılışı: künye, tek display-xl başlık ve kısa giriş. */
export function PageIntro({ locale, page }: { locale: Locale; page: PageKey }) {
  const dictionary = getDictionary(locale);
  const { slate, heading, lead } = dictionary[page];
  const number = pages.findIndex((item) => item.key === page) + 1;

  return (
    <section aria-labelledby="sayfa-basligi" className="frame py-24 xl:py-40">
      <SceneSlate locale={locale} sceneLabel={dictionary.ui.scene} number={number} title={slate} />
      <h1 id="sayfa-basligi" className="type-display-xl mt-8 break-words">
        {upper(heading, locale)}
      </h1>
      <p className="mt-8 max-w-[62ch] text-cream-muted">{lead}</p>
    </section>
  );
}
