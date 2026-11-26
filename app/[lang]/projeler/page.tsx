import { JsonLd } from "@/components/JsonLd";
import { PageIntro } from "@/components/PageIntro";
import { ProjectsStage, type StageProject } from "@/components/projects/ProjectsStage";
import { publicAssetExists } from "@/lib/assets";
import { getDictionary, upper } from "@/lib/i18n";
import { pageMetadata, resolveLocale, type LangParams } from "@/lib/page";
import { pageHref } from "@/lib/routes";
import { bcp47, ids, personNode } from "@/lib/seo";
import { absoluteUrl } from "@/lib/site-url";

export function generateMetadata({ params }: LangParams) {
  return pageMetadata(params, "projects");
}

export default async function ProjectsPage({ params }: LangParams) {
  const locale = await resolveLocale(params);
  const t = getDictionary(locale);
  const { projects, ui } = t;

  /*
   * Görsel kontrolü (build sırasında):
   * - iki dosya da varsa (proje1-oncesi / proje1-sonrasi) → gerçek öncesi/sonrası
   * - tek dosya varsa → öncesi aynı görselin S/B eskiz filtresi, sonrası tam renk
   * - dosya yoksa (Proje 4–5) → "ESKİZ → FİNAL" önizlemesi; dosya konunca kendiliğinden çalışır
   */
  const items: StageProject[] = projects.items.map((project, index) => {
    const found = project.images.filter((image) => publicAssetExists(image.src));
    const base = {
      id: project.id,
      number: index + 1,
      title: project.title,
      description: project.description,
      status: upper(projects.status[project.status as keyof typeof projects.status], locale),
      inProgress: project.status === "inProgress",
    };
    if (found.length >= 2) return { ...base, mode: "pair", before: found[0], after: found[found.length - 1] };
    if (found.length === 1) return { ...base, mode: "single", before: found[0], after: found[0] };
    const alt = project.images[0]?.alt ?? project.title;
    return { ...base, mode: "slot", before: { src: "", alt }, after: { src: "", alt } };
  });

  const url = absoluteUrl(pageHref(locale, "projeler"));
  const jsonLd = [
    personNode(locale),
    {
      "@type": "CollectionPage",
      "@id": `${url}#webpage`,
      url,
      name: t.meta.projects.title,
      description: t.meta.projects.description,
      inLanguage: bcp47(locale),
      isPartOf: { "@id": ids.website },
      about: { "@type": "Course", name: `${projects.courseCode} ${projects.courseName}`, courseCode: projects.courseCode },
      mainEntity: {
        "@type": "ItemList",
        numberOfItems: projects.items.length,
        itemListElement: projects.items.map((project, index) => {
          const image = project.images.filter((img) => publicAssetExists(img.src)).at(-1);
          return {
            "@type": "ListItem",
            position: index + 1,
            item: {
              "@type": "CreativeWork",
              "@id": `${url}#${project.id}`,
              name: project.title,
              description: project.description,
              creativeWorkStatus: projects.status[project.status as keyof typeof projects.status],
              creator: { "@id": ids.person },
              ...(image && { image: absoluteUrl(image.src) }),
            },
          };
        }),
      },
    },
  ];

  return (
    <>
      <JsonLd nodes={jsonLd} />
      <PageIntro locale={locale} page="projects" />
      <ProjectsStage
        items={items}
        locale={locale}
        labels={{
          ...projects.stage,
          slate: `${upper(ui.scene, locale)} 03 — ${upper(projects.stage.kicker, locale)}`,
          course: `${projects.courseCode} · ${upper(projects.courseName, locale)}`,
          itemLabel: upper(projects.itemLabel, locale),
          before: upper(projects.compare.before, locale),
          after: upper(projects.compare.after, locale),
          castAll: upper(projects.stage.castAll, locale),
          casting: upper(projects.stage.casting, locale),
          sketch: upper(projects.stage.sketch, locale),
          final: upper(projects.stage.final, locale),
          slotLabel: upper(projects.slotLabel, locale),
        }}
      />
    </>
  );
}
