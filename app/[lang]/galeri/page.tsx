import { PageIntro } from "@/components/PageIntro";
import { pageMetadata, resolveLocale, type LangParams } from "@/lib/page";

export function generateMetadata({ params }: LangParams) {
  return pageMetadata(params, "gallery");
}

export default async function GalleryPage({ params }: LangParams) {
  const locale = await resolveLocale(params);
  return <PageIntro locale={locale} page="gallery" />;
}
