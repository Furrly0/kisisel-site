import { JsonLd } from "@/components/JsonLd";
import { bcp47, ids, personNode, websiteNode } from "@/lib/seo";
import { absoluteUrl } from "@/lib/site-url";
import Image from "next/image";
import Link from "next/link";
import { CtaLink } from "@/components/CtaLink";
import { FilmStrip, type StripFrame } from "@/components/home/FilmStrip";
import { FramePlaceholder } from "@/components/home/FramePlaceholder";
import { HeroScene } from "@/components/home/HeroScene";
import { VisionTeaser } from "@/components/home/VisionTeaser";
import { LineRise, Reveal, Wipe } from "@/components/motion/Reveal";
import { SceneSlate } from "@/components/SceneSlate";
import { publicAssetExists } from "@/lib/assets";
import { getDictionary, upper } from "@/lib/i18n";
import { pageMetadata, resolveLocale, type LangParams } from "@/lib/page";
import { pageHref } from "@/lib/routes";

export function generateMetadata({ params }: LangParams) {
  return pageMetadata(params, "home");
}

/** Editoryal ritim (6 proje): geniş 16:9 / dar 4:5. Dar kartlar masaüstünde aşağı kaydırılır. */
const LAYOUT = [
  { cell: "md:col-span-8 xl:col-span-7", frame: "aspect-video" },
  { cell: "md:col-span-8 xl:col-span-5 xl:mt-40", frame: "aspect-[4/5]" },
  { cell: "md:col-span-8 xl:col-span-5", frame: "aspect-[4/5]" },
  { cell: "md:col-span-8 xl:col-span-7 xl:-mt-24", frame: "aspect-video" },
  { cell: "md:col-span-8 xl:col-span-7", frame: "aspect-video" },
  { cell: "md:col-span-8 xl:col-span-5 xl:mt-40", frame: "aspect-[4/5]" },
];

const sceneGap = "py-24 xl:py-40";

export default async function HomePage({ params }: LangParams) {
  const locale = await resolveLocale(params);
  const t = getDictionary(locale);
  const { home, site, ui } = t;
  const [first, ...rest] = upper(home.heading, locale).split(" ");
  const slate = (number: number, title: string) => ({ locale, sceneLabel: ui.scene, number, title });
  const pending = upper(home.framePending, locale);

  const allProjects = t.projects.items;
  const done = allProjects.filter((item) => item.status === "completed").length;
  // 6 projenin tamamı: yapım aşamasındakiler (4, 5) açık "çekim devam ediyor" slotuyla görünür.
  const featured = allProjects.map((project, index) => {
    const cover = project.images.at(-1);
    return { ...project, number: index + 1, cover, hasImage: !!cover && publicAssetExists(cover.src) };
  });
  const slotLabel = upper(t.projects.slotLabel, locale);

  // Zorunlu kareler her zaman gösterilir (yoksa placeholder); opsiyoneller sadece dosya varsa.
  const frames: StripFrame[] = t.gallery.items
    .map((item) => ({ ...item, exists: publicAssetExists(item.src) }))
    .filter((item) => !item.optional || item.exists)
    .map(({ id, src, alt, exists }) => ({ id, alt, src: exists ? src : null }));

  const jsonLd = [
    websiteNode(locale),
    personNode(locale),
    {
      "@type": "WebPage",
      "@id": `${absoluteUrl(pageHref(locale, ""))}#webpage`,
      url: absoluteUrl(pageHref(locale, "")),
      name: t.meta.home.title,
      description: t.meta.home.description,
      inLanguage: bcp47(locale),
      isPartOf: { "@id": ids.website },
      about: { "@id": ids.person },
    },
  ];

  return (
    <>
      <JsonLd nodes={jsonLd} />

      {/* SAHNE 01 — AÇILIŞ */}
      <HeroScene
        slate={`${upper(ui.scene, locale)} 01 — ${upper(home.slate, locale)}`}
        first={first}
        last={rest.join(" ")}
        lead={home.lead}
        meta={[site.university, site.unit, `${site.department} · ${site.classYear}`]}
        actions={
          <>
            <CtaLink href={pageHref(locale, "projeler")}>{upper(home.ctaPrimary, locale)}</CtaLink>
            <CtaLink href={pageHref(locale, "iletisim")} variant="ghost">
              {upper(home.ctaSecondary, locale)}
            </CtaLink>
          </>
        }
      />

      {/* SAHNE 02 — BEN KİMİM */}
      <section aria-labelledby="sahne-hakkimda" className={sceneGap}>
        <div className="frame grid gap-10 md:grid-cols-8 md:gap-x-6 xl:grid-cols-12">
          <div className="md:col-span-8 xl:col-span-5">
            <SceneSlate {...slate(2, home.about.title)} />
            <h2 id="sahne-hakkimda" className="type-display-lg mt-6">
              <LineRise>{upper(home.about.title, locale)}</LineRise>
            </h2>
          </div>
          <Reveal className="md:col-span-7 xl:col-span-7 xl:pt-10" delay={0.1}>
            <p className="max-w-[34ch] text-[clamp(1.375rem,2.4vw,2rem)] leading-[1.35] text-cream">
              {home.about.excerpt}
            </p>
            <CtaLink href={pageHref(locale, "hakkimda")} variant="ghost" className="mt-8">
              {upper(home.about.cta, locale)}
            </CtaLink>
          </Reveal>
        </div>
      </section>

      <VisionTeaser
        href={`${pageHref(locale, "hakkimda")}#vizyon`}
        kicker={upper(home.about.visionKicker, locale)}
        label={upper(home.about.visionCta, locale)}
      />

      {/* SAHNE 03 — PROJELER */}
      <section aria-labelledby="sahne-projeler" className={sceneGap}>
        <div className="frame">
          <div className="flex flex-col gap-6 md:flex-row md:items-end md:justify-between">
            <div>
              <SceneSlate {...slate(3, home.projects.title)} />
              <h2 id="sahne-projeler" className="type-display-lg mt-6">
                <LineRise>{upper(home.projects.title, locale)}</LineRise>
              </h2>
            </div>
            <Reveal className="md:max-w-[36ch] md:text-right">
              <p className="text-cream-muted">
                {t.projects.courseCode} · {home.projects.intro}
              </p>
              <p className="type-timecode mt-3 text-cream-muted">
                {String(allProjects.length).padStart(2, "0")} {upper(home.projects.total, locale)} ·{" "}
                {String(done).padStart(2, "0")} {upper(t.projects.status.completed, locale)} ·{" "}
                {String(allProjects.length - done).padStart(2, "0")} {upper(t.projects.status.inProgress, locale)}
              </p>
            </Reveal>
          </div>

          <ul className="mt-16 grid gap-16 md:grid-cols-8 md:gap-x-6 xl:mt-24 xl:grid-cols-12 xl:gap-y-24">
            {featured.map((project, index) => (
              <li key={project.id} className={LAYOUT[index % LAYOUT.length].cell}>
                <article className="group">
                  <Link href={`${pageHref(locale, "projeler")}#${project.id}`} className="block -outline-offset-2">
                    <Wipe className={`relative overflow-hidden ${LAYOUT[index % LAYOUT.length].frame}`}>
                      {project.hasImage && project.cover ? (
                        <Image
                          src={project.cover.src}
                          alt={project.cover.alt}
                          fill
                          sizes="(min-width: 80rem) 50vw, 100vw"
                          className="border border-seam object-cover transition-transform duration-(--dur-scene) ease-credit group-hover:scale-[1.03] motion-reduce:transition-none"
                        />
                      ) : (
                        <FramePlaceholder
                          alt={project.cover?.alt ?? project.title}
                          label={project.status === "inProgress" ? slotLabel : pending}
                        />
                      )}
                    </Wipe>
                    <Reveal className="mt-6 grid grid-cols-[auto_1fr] gap-x-6 gap-y-2">
                      <p className="type-timecode pt-2 text-cream-muted">
                        {upper(t.projects.itemLabel, locale)} {String(project.number).padStart(2, "0")} /{" "}
                        {String(allProjects.length).padStart(2, "0")}
                      </p>
                      <div>
                        <h3 className="type-heading transition-colors duration-(--dur-fast) group-hover:text-brass">
                          {project.title}
                        </h3>
                        <p className="mt-2 max-w-[48ch] text-cream-muted">{project.description}</p>
                        {project.status === "inProgress" && (
                          <p className="type-timecode mt-3 text-brass">{upper(t.projects.status.inProgress, locale)}</p>
                        )}
                      </div>
                    </Reveal>
                  </Link>
                </article>
              </li>
            ))}
          </ul>

          <Reveal className="mt-16 border-t border-seam pt-8 xl:mt-24">
            <CtaLink href={pageHref(locale, "projeler")}>{upper(home.projects.cta, locale)}</CtaLink>
          </Reveal>
        </div>
      </section>

      {/* SAHNE 04 — GALERİ */}
      <section aria-labelledby="sahne-galeri" className="pb-24 xl:pb-40">
        <div className="frame mb-12 flex flex-col gap-6 md:flex-row md:items-end md:justify-between xl:mb-16">
          <div>
            <SceneSlate {...slate(4, home.gallery.title)} />
            <h2 id="sahne-galeri" className="type-display-lg mt-6">
              <LineRise>{upper(home.gallery.title, locale)}</LineRise>
            </h2>
          </div>
          <Reveal className="flex flex-col gap-2 md:items-end">
            <p className="text-cream-muted">{home.gallery.intro}</p>
            <CtaLink href={pageHref(locale, "galeri")} variant="ghost">
              {upper(home.gallery.cta, locale)}
            </CtaLink>
          </Reveal>
        </div>
        <FilmStrip
          frames={frames}
          frameLabel={upper(home.gallery.frame, locale)}
          pendingLabel={pending}
        />
      </section>
    </>
  );
}
