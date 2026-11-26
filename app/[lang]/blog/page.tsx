import { JsonLd } from "@/components/JsonLd";
import { ArrowRight } from "lucide-react";
import Link from "next/link";
import { Reveal, Wipe } from "@/components/motion/Reveal";
import { PageIntro } from "@/components/PageIntro";
import { formatDate, getPosts, pad2, postHref, readingMinutes } from "@/lib/blog";
import { getDictionary, upper } from "@/lib/i18n";
import { pageMetadata, resolveLocale, type LangParams } from "@/lib/page";
import { pageHref } from "@/lib/routes";
import { bcp47, ids, personNode } from "@/lib/seo";
import { absoluteUrl } from "@/lib/site-url";

export function generateMetadata({ params }: LangParams) {
  return pageMetadata(params, "blog");
}

export default async function BlogPage({ params }: LangParams) {
  const locale = await resolveLocale(params);
  const { blog, meta } = getDictionary(locale);
  const posts = getPosts(locale);
  const U = (text: string) => upper(text, locale);
  const url = absoluteUrl(pageHref(locale, "blog"));
  const jsonLd = [
    personNode(locale),
    {
      "@type": "Blog",
      "@id": `${url}#blog`,
      url,
      name: meta.blog.title,
      description: meta.blog.description,
      inLanguage: bcp47(locale),
      isPartOf: { "@id": ids.website },
      author: { "@id": ids.person },
      blogPost: posts.map((post) => ({
        "@type": "BlogPosting",
        "@id": `${absoluteUrl(postHref(locale, post.slug))}#article`,
        headline: post.title,
        description: post.description,
        url: absoluteUrl(postHref(locale, post.slug)),
        datePublished: post.date,
        author: { "@id": ids.person },
      })),
    },
  ];

  return (
    <>
      <JsonLd nodes={jsonLd} />
      <PageIntro locale={locale} page="blog" />

      <section aria-labelledby="yazi-indeksi" className="frame pb-24 xl:pb-40">
        <h2 id="yazi-indeksi" className="type-timecode flex justify-between gap-4 border-b border-seam pb-4 text-cream-muted">
          <span>{U(blog.indexLabel)}</span>
          <span>
            {pad2(posts.length)} {U(blog.postLabel)}
          </span>
        </h2>

        <ol>
          {posts.map((post, index) => {
            const href = postHref(locale, post.slug);
            const cover = post.screenshots[0];
            const minutes = blog.readingTime.replace("{n}", String(readingMinutes(post)));
            return (
              <li key={post.slug} className="border-b border-seam">
                <article className="group relative grid gap-x-6 gap-y-6 py-12 md:grid-cols-8 xl:grid-cols-12 xl:py-16">
                  {/* Satırın tamamı tıklanır; klavye odağı yalnızca başlık linkindedir. */}
                  <Link href={href} aria-hidden="true" tabIndex={-1} className="absolute inset-0 z-10" />
                  {/* Kurgu çizgisi: hover/odakta satırın üstünde soldan sağa çizilir. */}
                  <span
                    aria-hidden="true"
                    className="absolute inset-x-0 -top-px h-px origin-left scale-x-0 bg-bordo transition-transform duration-(--dur-base) ease-(--ease-cut) group-focus-within:scale-x-100 group-hover:scale-x-100 motion-reduce:transition-none"
                  />

                  <Reveal className="md:col-span-2" delay={0.05}>
                    <p
                      aria-hidden="true"
                      className="font-display text-[clamp(3.5rem,9vw,7.5rem)] leading-[0.82] font-extrabold tracking-[-0.02em] text-cream-muted tabular-nums transition-colors duration-(--dur-fast) [font-stretch:75%] group-hover:text-cream"
                    >
                      {pad2(index + 1)}
                    </p>
                  </Reveal>

                  <Reveal className="md:col-span-6 xl:col-span-6" delay={0.1}>
                    <p className="type-timecode flex flex-wrap items-center gap-x-3 gap-y-2 text-cream-muted">
                      <span className="border border-seam px-2 py-1.5 text-cream">{U(post.category)}</span>
                      <time dateTime={post.date}>{U(formatDate(post.date, locale))}</time>
                      <span aria-hidden="true">·</span>
                      <span>{U(minutes)}</span>
                    </p>
                    <h3 className="type-heading mt-6 max-w-[26ch]">
                      <Link href={href} className="relative z-20 transition-colors duration-(--dur-fast) group-hover:text-brass">
                        {post.title}
                      </Link>
                    </h3>
                    <p className="mt-5 max-w-[58ch] text-cream-muted">{post.description}</p>
                    <p aria-hidden="true" className="type-label mt-8 inline-flex items-center gap-3 text-cream">
                      <span className="link-signal">{U(blog.readMore)}</span>
                      <ArrowRight className="size-4 transition-transform duration-(--dur-fast) group-hover:translate-x-1 motion-reduce:transition-none" />
                    </p>
                  </Reveal>

                  {cover && (
                    <Wipe className="md:col-span-8 xl:col-span-4 xl:pt-2" delay={0.15}>
                      <div className="overflow-hidden border border-seam bg-velvet">
                        {/* eslint-disable-next-line @next/next/no-img-element -- statik SVG */}
                        <img
                          src={cover.src}
                          alt={cover.alt}
                          width={1600}
                          height={900}
                          loading={index === 0 ? "eager" : "lazy"}
                          decoding="async"
                          className="block aspect-video h-auto w-full transition-transform duration-(--dur-scene) ease-(--ease-credit) group-hover:scale-[1.03] motion-reduce:transition-none"
                        />
                      </div>
                    </Wipe>
                  )}
                </article>
              </li>
            );
          })}
        </ol>
      </section>
    </>
  );
}
