import { JsonLd } from "@/components/JsonLd";
import { PageIntro } from "@/components/PageIntro";
import { ProjectsStage, type StageProject } from "@/components/projects/ProjectsStage";
import { publicAssetExists } from "@/lib/assets";
import { getDictionary, upper } from "@/lib/i18n";
import { pageMetadata, resolveLocale, type LangParams } from "@/lib/page";
import { resolveProjectSteps, stepNames } from "@/lib/project-steps";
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

  // Aşamalar build sırasında public/images/projeler/ taranarak algılanır (bkz. lib/project-steps.ts).
  const items: StageProject[] = projects.items.map((project, index) => {
    const steps = resolveProjectSteps(index + 1, project, locale);
    return {
      id: project.id,
      number: index + 1,
      title: project.title,
      description: project.description,
      status: upper(projects.status[project.status as keyof typeof projects.status], locale),
      inProgress: project.status === "inProgress",
      steps,
      slot: steps.every((step) => step.src === null),
    };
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
          ...stepNames(projects.stage, locale),
          slate: `${upper(ui.scene, locale)} 03 — ${upper(projects.stage.kicker, locale)}`,
          course: `${projects.courseCode} · ${upper(projects.courseName, locale)}`,
          itemLabel: upper(projects.itemLabel, locale),
          toFinal: upper(projects.stage.toFinal, locale),
          toInitial: upper(projects.stage.toInitial, locale),
          casting: upper(projects.stage.casting, locale),
          slotLabel: upper(projects.slotLabel, locale),
        }}
      />
    </>
  );
}
