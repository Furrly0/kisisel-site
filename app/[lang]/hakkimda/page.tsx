import { JsonLd } from "@/components/JsonLd";
import { bcp47, ids, personNode } from "@/lib/seo";
import { absoluteUrl } from "@/lib/site-url";
import { AboutTabs, type AboutTab } from "@/components/about/AboutTabs";
import { Portrait } from "@/components/about/Portrait";
import { RichText } from "@/components/about/RichText";
import { ScheduleTable } from "@/components/about/ScheduleTable";
import { SkillMeter } from "@/components/about/SkillMeter";
import { CinemaVision } from "@/components/about/CinemaVision";
import { LineRise, Reveal } from "@/components/motion/Reveal";
import { SceneSlate } from "@/components/SceneSlate";
import { publicAssetExists } from "@/lib/assets";
import { getDictionary, upper } from "@/lib/i18n";
import { pageMetadata, resolveLocale, type LangParams } from "@/lib/page";
import { pageHref } from "@/lib/routes";

export function generateMetadata({ params }: LangParams) {
  return pageMetadata(params, "about");
}

const panelGap = "frame py-20 xl:py-32";

export default async function AboutPage({ params }: LangParams) {
  const locale = await resolveLocale(params);
  const t = getDictionary(locale);
  const { about, site, ui, home } = t;
  const abbr = about.abbreviations;
  const U = (text: string) => upper(text, locale);
  const photoSrc = publicAssetExists(about.photo.src) ? about.photo.src : null;
  const percentText = locale === "tr" ? "%{n}" : "{n}%";

  /** Panel künyesi: "01 / 05 — BEN KİMİM" */
  const kunye = (n: number, title: string) => (
    <p className="type-timecode text-cream-muted">
      {String(n).padStart(2, "0")} / 05 — {U(title)}
    </p>
  );
  const panelTitle = (id: string, text: string) => (
    <h2 id={id} className="type-display-lg mt-6">
      <LineRise>{U(text)}</LineRise>
    </h2>
  );

  const codeLines = about.codeSample.code.split("\n");

  const tabs: AboutTab[] = [
    {
      id: "ben-kimim",
      label: U(about.tabs.whoAmI),
      panel: (
        <div className={`${panelGap} grid gap-12 md:grid-cols-8 md:gap-x-6 xl:grid-cols-12`}>
          <div className="md:col-span-8 xl:col-span-5">
            {kunye(1, about.whoAmI.title)}
            {panelTitle("baslik-ben-kimim", about.whoAmI.title)}
          </div>
          <div className="md:col-span-8 xl:col-span-7 xl:pt-10">
            <Reveal>
              <p className="max-w-[34ch] text-[clamp(1.375rem,2.4vw,2rem)] leading-[1.35]">
                <RichText text={about.whoAmI.text} abbr={abbr} />
              </p>
              <p className="mt-8 max-w-[62ch] text-cream-muted">
                <RichText text={about.whoAmI.detail} abbr={abbr} />
              </p>
            </Reveal>
            <Reveal delay={0.1}>
              <figure className="mt-14 border-t border-seam pt-8">
                <figcaption>
                  <span className="type-timecode flex justify-between gap-4 text-cream-muted">
                    <span>{U(about.codeSample.title)}</span>
                    <span>{U(about.codeSample.language)}</span>
                  </span>
                  <span className="mt-4 block max-w-[62ch] text-cream-muted">
                    <RichText text={about.codeSample.note} abbr={abbr} />
                  </span>
                </figcaption>
                <pre className="mt-6 overflow-x-auto border border-seam bg-wine p-5 font-mono text-[0.875rem] leading-[1.75] md:p-8">
                  <code>
                    {codeLines.map((line, i) => (
                      <span key={i} className={line.trim().startsWith("//") ? "block text-cream-muted" : "block text-cream"}>
                        {line || " "}
                      </span>
                    ))}
                  </code>
                </pre>
              </figure>
            </Reveal>
          </div>
        </div>
      ),
    },
    {
      id: "vizyon",
      label: U(about.tabs.vision),
      panel: (
        <CinemaVision
          contactHref={`${pageHref(locale, "iletisim")}?sahne=vizyon`}
          labels={{
            button: U(about.vision.button),
            title: U(about.vision.title),
            sceneSlate: U(about.vision.sceneSlate),
            kicker: U(about.vision.kicker),
            seatHint: U(about.vision.seatHint),
            curtainHint: U(about.vision.curtainHint),
            quote: about.vision.quote,
            quoteSource: about.vision.quoteSource,
            text: about.vision.text,
            exit: U(about.vision.exit),
            startNow: U(about.vision.startNow),
            exitHint: U(about.vision.exitHint),
            sceneLabel: about.vision.sceneLabel,
            wizardReadingAlt: about.vision.wizardReadingAlt,
            wizardCastingAlt: about.vision.wizardCastingAlt,
          }}
          intro={
            <>
              {kunye(2, about.vision.title)}
              {panelTitle("baslik-vizyon", about.vision.title)}
            </>
          }
          outro={
            <p className="max-w-[48ch] border-l-2 border-brass pl-6 font-serif text-[clamp(1.125rem,2vw,1.5rem)] leading-[1.45] text-cream-muted">
              {about.vision.lead}
            </p>
          }
        />
      ),
    },
    {
      id: "ilgi-alanlari",
      label: U(about.tabs.interests),
      panel: (
        <div className={panelGap}>
          {kunye(3, about.interests.title)}
          {panelTitle("baslik-ilgi", about.interests.title)}
          <ul className="mt-14 grid border-t border-seam md:grid-cols-2 md:gap-x-6 xl:mt-20">
            {about.interests.items.map((item, i) => (
              <li key={item} className="border-b border-seam">
                <Reveal delay={i * 0.06} className="flex items-baseline gap-5 py-6 xl:py-8">
                  <span aria-hidden="true" className="size-2 shrink-0 translate-y-[-0.2em] bg-bordo" />
                  <span className="type-heading">
                    <RichText text={item} abbr={abbr} />
                  </span>
                </Reveal>
              </li>
            ))}
          </ul>
        </div>
      ),
    },
    {
      id: "yetenekler",
      label: U(about.tabs.skills),
      panel: (
        <div className={panelGap}>
          <div className="flex flex-col gap-6 md:flex-row md:items-end md:justify-between">
            <div>
              {kunye(4, about.skills.title)}
              {panelTitle("baslik-yetenekler", about.skills.title)}
            </div>
            <p className="text-cream-muted md:max-w-[30ch] md:text-right">{about.skills.note}</p>
          </div>
          <ol className="mt-14 grid gap-10 xl:mt-20 xl:gap-12">
            {about.skills.items.map((skill, i) => (
              <li key={skill.name} className="grid grid-cols-[2.5rem_1fr] gap-x-4 md:grid-cols-[4rem_1fr]">
                <span aria-hidden="true" className="type-timecode pt-2 text-cream-muted">
                  {String(i + 1).padStart(2, "0")}
                </span>
                <SkillMeter percent={skill.percent} label={skill.name} percentText={percentText} delay={i * 0.06}>
                  <RichText text={skill.name} abbr={abbr} />
                </SkillMeter>
              </li>
            ))}
          </ol>
        </div>
      ),
    },
    {
      id: "ders-programi",
      label: U(about.tabs.schedule),
      panel: (
        <div className={panelGap}>
          <div className="flex flex-col gap-6 md:flex-row md:items-end md:justify-between">
            <div>
              {kunye(5, about.tabs.schedule)}
              {panelTitle("baslik-ders-programi", about.schedule.title)}
            </div>
            <p className="flex items-center gap-3 text-cream-muted">
              <span aria-hidden="true" className="h-5 w-[3px] shrink-0 bg-bordo" />
              {about.schedule.highlightNote}
            </p>
          </div>
          <p className="type-timecode mt-12 text-cream-muted md:hidden">{U(about.schedule.scrollHint)} →</p>
          <Reveal className="mt-4 md:mt-14">
            <ScheduleTable schedule={about.schedule} />
          </Reveal>
        </div>
      ),
    },
  ];

  const jsonLd = [
    personNode(locale),
    {
      "@type": "ProfilePage",
      "@id": `${absoluteUrl(pageHref(locale, "hakkimda"))}#webpage`,
      url: absoluteUrl(pageHref(locale, "hakkimda")),
      name: t.meta.about.title,
      description: t.meta.about.description,
      inLanguage: bcp47(locale),
      isPartOf: { "@id": ids.website },
      mainEntity: { "@id": ids.person },
    },
  ];

  return (
    <>
      <JsonLd nodes={jsonLd} />

      {/* SAHNE 02 — HAKKIMDA */}
      <section aria-labelledby="sayfa-basligi" className="frame pt-16 pb-20 xl:pt-24 xl:pb-32">
        <SceneSlate locale={locale} sceneLabel={ui.scene} number={2} title={about.slate} />
        <h1 id="sayfa-basligi" className="type-display-xl mt-8 break-words">
          <LineRise>{U(about.heading)}</LineRise>
        </h1>

        <div className="mt-14 grid gap-14 md:grid-cols-8 md:gap-x-6 xl:mt-20 xl:grid-cols-12">
          <Reveal className="px-3 md:col-span-4 xl:col-span-4">
            <Portrait
              src={photoSrc}
              alt={about.photo.alt}
              label={U(about.photo.label)}
              pendingLabel={U(home.framePending)}
              name={U(site.name)}
            />
          </Reveal>

          <Reveal className="md:col-span-4 xl:col-span-7 xl:col-start-6" delay={0.1}>
            <p className="max-w-[30ch] font-display text-[clamp(1.375rem,2.6vw,2rem)] leading-[1.15] font-semibold [font-stretch:87.5%]">
              <RichText text={about.lead} abbr={abbr} />
            </p>
            <h2 className="type-timecode mt-12 text-cream-muted">{U(about.resume.title)}</h2>
            <dl className="mt-4 border-t border-seam">
              {about.resume.items.map((item) => (
                <div key={item.label} className="grid gap-1 border-b border-seam py-4 xl:grid-cols-[12rem_1fr] xl:gap-6">
                  <dt className="type-timecode pt-1 text-cream-muted">{U(item.label)}</dt>
                  <dd>
                    <RichText text={item.value} abbr={abbr} />
                  </dd>
                </div>
              ))}
            </dl>
          </Reveal>
        </div>
      </section>

      <section aria-label={about.tabsLabel}>
        <AboutTabs tabs={tabs} label={about.tabsLabel} />
      </section>
    </>
  );
}
