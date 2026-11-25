import { PageIntro } from "@/components/PageIntro";
import { pageMetadata, resolveLocale, type LangParams } from "@/lib/page";

export function generateMetadata({ params }: LangParams) {
  return pageMetadata(params, "home");
}

export default async function HomePage({ params }: LangParams) {
  const locale = await resolveLocale(params);
  return <PageIntro locale={locale} page="home" />;
}
