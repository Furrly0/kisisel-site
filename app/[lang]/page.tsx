import { JsonLd } from "@/components/JsonLd";
import { bcp47, ids, personNode, websiteNode } from "@/lib/seo";
import { absoluteUrl } from "@/lib/site-url";
import { CtaLink } from "@/components/CtaLink";
import { Portrait } from "@/components/about/Portrait";
import { RailMap } from "@/components/about/RailMap";
import { FilmStrip, type StripFrame } from "@/components/home/FilmStrip";
import { HeroScene } from "@/components/home/HeroScene";
import { HomeProjects } from "@/components/home/HomeProjects";
import { WandStage, WandStand } from "@/components/home/WandStage";
import { VisionTeaser } from "@/components/home/VisionTeaser";
import { LineRise, Reveal } from "@/components/motion/Reveal";
import { SceneSlate } from "@/components/SceneSlate";
import { publicAssetExists } from "@/lib/assets";
import { toRatio } from "@/lib/frame-ratio";
import { getDictionary, upper } from "@/lib/i18n";
import { pageMetadata, resolveLocale, type LangParams } from "@/lib/page";
import { resolveProjectSteps, stepNames } from "@/lib/project-steps";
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
  const why = t.about.whyMe;
  const vision = t.about.vision;
  const photoSrc = publicAssetExists(t.about.photo.src) ? t.about.photo.src : null;

  const allProjects = t.projects.items;
  const done = allProjects.filter((item) => item.status === "completed").length;
  // 6 projenin tamamı, Projeler sayfasıyla aynı build-zamanı aşama algılamasıyla (2 veya 3 aşama).
  const featured = allProjects.map((project, index) => ({
    id: project.id,
    number: index + 1,
    title: project.title,
    description: project.description,
    inProgress: project.status === "inProgress",
    steps: resolveProjectSteps(index + 1, project, locale),
    href: `${pageHref(locale, "projeler")}#${project.id}`,
  }));
  const wandLabels = {
    ...home.wand,
    standKicker: upper(home.wand.standKicker, locale),
    take: upper(home.wand.take, locale),
    drop: upper(home.wand.drop, locale),
    dropEsc: upper(home.wand.dropEsc, locale),
    inHand: upper(home.wand.inHand, locale),
    hold: upper(home.wand.hold, locale),
    charging: upper(home.wand.charging, locale),
    ready: upper(home.wand.ready, locale),
    holeKicker: upper(home.wand.holeKicker, locale),
    restore: upper(home.wand.restore, locale),
  };

  // Zorunlu kareler her zaman gösterilir (yoksa placeholder); opsiyoneller sadece dosya varsa.
  const frames: StripFrame[] = t.gallery.items
    .map((item) => ({ ...item, exists: publicAssetExists(item.src) }))
    .filter((item) => !item.optional || item.exists)
    .map(({ id, src, alt, aspect, exists }) => ({ id, alt, ratio: toRatio(aspect), src: exists ? src : null }));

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
      <WandStage labels={wandLabels} contactHref={pageHref(locale, "iletisim")}>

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
          <div className="md:col-span-8 xl:col-span-12">
            <SceneSlate {...slate(2, home.about.title)} />
            <h2 id="sahne-hakkimda" className="type-display-lg mt-6">
              <LineRise>{upper(home.about.title, locale)}</LineRise>
            </h2>
          </div>
          <Reveal className="mx-auto w-full max-w-[20rem] px-3 md:col-span-3 md:mx-0 md:max-w-none xl:col-span-4">
            <Portrait
              src={photoSrc}
              alt={t.about.photo.alt}
              label={upper(t.about.photo.label, locale)}
              pendingLabel={pending}
              name={upper(site.name, locale)}
            />
          </Reveal>
          <Reveal className="md:col-span-5 md:pt-4 xl:col-span-7 xl:col-start-6 xl:pt-10" delay={0.1}>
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
        kicker={upper(home.about.visionKicker, locale)}
        label={upper(home.about.visionCta, locale)}
        contactHref={`${pageHref(locale, "iletisim")}?sahne=vizyon`}
        scene={{
          sceneLabel: vision.sceneLabel,
          sceneSlate: upper(vision.sceneSlate, locale),
          title: upper(vision.title, locale),
          quote: vision.quote,
          quoteSource: vision.quoteSource,
          text: vision.text,
          exit: upper(vision.exit, locale),
          cta: upper(vision.cta, locale),
          back: upper(home.about.visionBack, locale),
          wizardReadingAlt: vision.wizardReadingAlt,
          wizardCastingAlt: vision.wizardCastingAlt,
        }}
      />

      {/* NEDEN BEN? — Sürgülü Karşılaştırma Perdesi (normal akış, kilit yok) */}
      <section aria-labelledby="sahne-neden-ben" className={sceneGap}>
        <div className="frame">
          <div className="flex flex-col gap-6 md:flex-row md:items-end md:justify-between">
            <div>
              <p className="type-timecode text-brass">{upper(why.rails.title, locale)}</p>
              <h2 id="sahne-neden-ben" className="type-display-lg mt-6">
                <LineRise>{upper(why.title, locale)}</LineRise>
              </h2>
            </div>
            <Reveal className="md:max-w-[40ch] md:text-right">
              <p className="text-cream-muted">{why.lead}</p>
            </Reveal>
          </div>

          <Reveal className="mt-10 xl:mt-14">
            <RailMap
              labels={{
                figureLabel: why.rails.figureLabel,
                hint: upper(why.rails.curtain.hint, locale),
                presetsLabel: why.rails.curtain.presetsLabel,
                presets: {
                  classic: upper(why.rails.curtain.presets.classic, locale),
                  middle: upper(why.rails.curtain.presets.middle, locale),
                  right: upper(why.rails.curtain.presets.right, locale),
                },
                rangeLabel: why.rails.curtain.rangeLabel,
                classic: {
                  label: why.rails.classic.label,
                  end: upper(why.rails.classic.end, locale),
                  stops: why.rails.classic.stops,
                },
                right: {
                  label: why.rails.right.label,
                  badge: upper(why.rails.curtain.badge, locale),
                  summary: why.rails.curtain.summary,
                  stops: why.rails.right.stops,
                },
              }}
            />
          </Reveal>

          <Reveal className="mt-10 border-t border-seam pt-8 xl:mt-14">
            <CtaLink href={`${pageHref(locale, "hakkimda")}#neden-ben`}>{upper(home.about.whyCta, locale)}</CtaLink>
          </Reveal>
        </div>
      </section>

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

          <Reveal className="mt-10 xl:mt-14">
            <WandStand />
          </Reveal>

          <HomeProjects
            items={featured}
            layout={LAYOUT}
            labels={{
              ...stepNames(t.projects.stage, locale),
              itemLabel: upper(t.projects.itemLabel, locale),
              inProgress: upper(t.projects.status.inProgress, locale),
              stepsLabel: t.projects.stage.stepsLabel,
              stepGo: t.projects.stage.stepGo,
              stepShown: t.projects.stage.stepShown,
            }}
          />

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
      </WandStage>
    </>
  );
}
