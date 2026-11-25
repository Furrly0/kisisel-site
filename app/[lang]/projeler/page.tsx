import { PageIntro } from "@/components/PageIntro";
import { pageMetadata, resolveLocale, type LangParams } from "@/lib/page";

export function generateMetadata({ params }: LangParams) {
  return pageMetadata(params, "projects");
}

export default async function ProjectsPage({ params }: LangParams) {
  const locale = await resolveLocale(params);
  return <PageIntro locale={locale} page="projects" />;
}
