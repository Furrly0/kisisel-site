import { JsonLd } from "@/components/JsonLd";
import { bcp47, ids, personNode } from "@/lib/seo";
import { absoluteUrl } from "@/lib/site-url";
import { Portrait } from "@/components/about/Portrait";
import { RichText } from "@/components/about/RichText";
import { ScheduleTable } from "@/components/about/ScheduleTable";
import { SkillMeter } from "@/components/about/SkillMeter";
import { CinemaVision } from "@/components/about/CinemaVision";
import { SectionNav } from "@/components/about/SectionNav";
import { WhyScene } from "@/components/about/WhyScene";
import { RailMap } from "@/components/about/RailMap";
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
/** Bölüm başı yapışkan header + bölüm çubuğunun altına hizalanır (doğrudan #id ile açılışta da). */
const anchor = "scroll-mt-[calc(var(--header-h)+var(--tabbar-h))]";

export default async function AboutPage({ params }: LangParams) {
  const locale = await resolveLocale(params);
  const t = getDictionary(locale);
  const { about, site, ui, home } = t;
  const abbr = about.abbreviations;
  const U = (text: string) => upper(text, locale);
  const photoSrc = publicAssetExists(about.photo.src) ? about.photo.src : null;
  const percentText = locale === "tr" ? "%{n}" : "{n}%";

  /** Panel künyesi: "01 / 06 — BEN KİMİM" */
  const kunyeNo = (n: number) => `${String(n).padStart(2, "0")} / 06`;
  const kunye = (n: number, title: string) => (
    <p className="type-timecode text-cream-muted">
      {kunyeNo(n)} — {U(title)}
    </p>
  );
  const contactHref = pageHref(locale, "iletisim");
  const why = about.whyMe;
  const panelTitle = (id: string, text: string) => (
    <h2 id={id} className="type-display-lg mt-6">
      <LineRise>{U(text)}</LineRise>
    </h2>
  );

  const codeLines = about.codeSample.code.split("\n");

  const sections: { id: string; label: string; labelledBy: string; panel: React.ReactNode }[] = [
    {
      id: "ben-kimim",
      label: U(about.tabs.whoAmI),
      labelledBy: "baslik-ben-kimim",
      panel: (
        <div className={`${panelGap} grid gap-12 md:grid-cols-8 md:gap-x-6 xl:grid-cols-12`}>
          <div className="md:col-span-8 xl:col-span-12">
            {kunye(1, about.whoAmI.title)}
            {panelTitle("baslik-ben-kimim", about.whoAmI.title)}
          </div>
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
            <h3 className="type-timecode mt-12 text-cream-muted">{U(about.resume.title)}</h3>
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
          <div className="md:col-span-8 xl:col-span-7 xl:col-start-6 xl:pt-6">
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
      labelledBy: "baslik-vizyon",
      panel: (
        <CinemaVision
          contactHref={`${contactHref}?sahne=vizyon`}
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
            cta: U(about.vision.cta),
            scrollHint: U(about.vision.scrollHint),
            sceneLabel: about.vision.sceneLabel,
            wizardReadingAlt: about.vision.wizardReadingAlt,
            wizardCastingAlt: about.vision.wizardCastingAlt,
          }}
          intro={
            /* Ortalanmış jenerik başlığı: pirinç künye · cesur başlık · pirinç ayırıcı · davet. */
            <>
              <p className="type-timecode text-brass">
                {kunyeNo(2)} · {U(about.vision.sceneSlate)}
              </p>
              {panelTitle("baslik-vizyon", about.vision.title)}
              <span aria-hidden="true" className="mt-8 flex items-center gap-3">
                <span className="h-px w-14 bg-brass/70 md:w-24" />
                <span className="size-1.5 rotate-45 bg-brass" />
                <span className="h-px w-14 bg-brass/70 md:w-24" />
              </span>
              <p className="mt-6 max-w-[40ch] font-serif text-[clamp(1.0625rem,1.8vw,1.3125rem)] leading-[1.5] text-cream-muted italic">
                {about.vision.invite}
              </p>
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
      id: "neden-ben",
      label: U(about.tabs.whyMe),
      labelledBy: "baslik-neden-ben",
      panel: (
        <>
          <div className="frame flex flex-col gap-6 pt-20 pb-14 md:flex-row md:items-end md:justify-between xl:pt-32 xl:pb-20">
            <div>
              {kunye(3, why.title)}
              {panelTitle("baslik-neden-ben", why.title)}
            </div>
            <p className="max-w-[40ch] text-cream-muted md:text-right">{why.lead}</p>
          </div>

          {/* 1) Doğru Yol Şeması → 2) tam ekran başlık → 3) Şahgaga uçuşu (WhyScene) */}
          <section aria-labelledby="baslik-dogru-yol" className="frame pb-20 xl:pb-28">
            <h3 id="baslik-dogru-yol" className="type-heading">
              {why.rails.title}
            </h3>
            <Reveal className="mt-8">
              <RailMap
                labels={{
                  figureLabel: why.rails.figureLabel,
                  hint: U(why.rails.curtain.hint),
                  presetsLabel: why.rails.curtain.presetsLabel,
                  presets: {
                    classic: U(why.rails.curtain.presets.classic),
                    middle: U(why.rails.curtain.presets.middle),
                    right: U(why.rails.curtain.presets.right),
                  },
                  rangeLabel: why.rails.curtain.rangeLabel,
                  classic: { label: why.rails.classic.label, end: U(why.rails.classic.end), stops: why.rails.classic.stops },
                  right: {
                    label: why.rails.right.label,
                    badge: U(why.rails.curtain.badge),
                    summary: why.rails.curtain.summary,
                    stops: why.rails.right.stops,
                  },
                }}
              />
            </Reveal>
          </section>

          <WhyScene
            title={U(why.flight.title)}
            titleId="baslik-ucus"
            titleHint={U(why.flight.titleHint)}
            contactHref={contactHref}
            labels={{
              ...why.flight,
              slate: U(why.flight.slate),
              petHint: U(why.flight.petHint),
              flyHint: U(why.flight.flyHint),
              flyHintTouch: U(why.flight.flyHintTouch),
              keysHint: U(why.flight.keysHint),
              land: U(why.flight.land),
              startNow: U(why.flight.startNow),
              call: U(why.flight.call),
              exitHint: U(why.flight.exitHint),
            }}
          />
        </>
      ),
    },
    {
      id: "ilgi-alanlarim",
      label: U(about.tabs.interests),
      labelledBy: "baslik-ilgi",
      panel: (
        <div className={`${panelGap} border-t border-seam`}>
          {kunye(4, about.interests.title)}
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
      id: "yeteneklerim",
      label: U(about.tabs.skills),
      labelledBy: "baslik-yetenekler",
      panel: (
        <div className={`${panelGap} border-t border-seam`}>
          <div className="flex flex-col gap-6 md:flex-row md:items-end md:justify-between">
            <div>
              {kunye(5, about.skills.title)}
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
      labelledBy: "baslik-ders-programi",
      panel: (
        <div className={`${panelGap} border-t border-seam`}>
          <div className="flex flex-col gap-6 md:flex-row md:items-end md:justify-between">
            <div>
              {kunye(6, about.tabs.schedule)}
              {panelTitle("baslik-ders-programi", about.schedule.title)}
            </div>
            <p className="flex items-center gap-3 text-cream-muted">
              <span aria-hidden="true" className="h-5 w-[3px] shrink-0 bg-bordo" />
              {about.schedule.highlightNote}
            </p>
          </div>
          <p className="type-timecode mt-12 text-brass md:mt-14">{U(about.schedule.cellHint)}</p>
          <p className="type-timecode mt-2 text-cream-muted md:hidden">{U(about.schedule.scrollHint)} →</p>
          <Reveal className="mt-4">
            <ScheduleTable schedule={about.schedule} projectsHref={pageHref(locale, "projeler")} />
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
      <section aria-labelledby="sayfa-basligi" className="frame pt-16 pb-14 xl:pt-24 xl:pb-20">
        <SceneSlate locale={locale} sceneLabel={ui.scene} number={2} title={about.slate} />
        <h1 id="sayfa-basligi" className="type-display-xl mt-8 break-words">
          <LineRise>{U(about.heading)}</LineRise>
        </h1>

      </section>

      {/* Tek sürekli dikey akış: yapışkan çubuk yalnızca hızlı geçiş + scroll-spy */}
      <div>
        <SectionNav links={sections.map(({ id, label }) => ({ id, label }))} label={about.tabsLabel} />
        {sections.map((section) => (
          <section key={section.id} id={section.id} aria-labelledby={section.labelledBy} className={anchor}>
            {section.panel}
          </section>
        ))}
      </div>
    </>
  );
}
