import { ArrowLeft, ArrowRight } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { PostBody } from "@/components/blog/PostBody";
import { ReadingProgress } from "@/components/blog/ReadingProgress";
import { CtaLink } from "@/components/CtaLink";
import { formatDate, getPost, getPosts, pad2, postHref, readingMinutes, wordCount } from "@/lib/blog";
import { defaultLocale, getDictionary, isLocale, upper, type Locale } from "@/lib/i18n";
import { pageHref } from "@/lib/routes";

type Params = { params: Promise<{ lang: string; slug: string }> };

export const dynamicParams = false;

/** Slug'lar iki dilde aynı: /tr/blog/x/ ve /en/blog/x/ birlikte üretilir. */
export function generateStaticParams() {
  return getPosts(defaultLocale).map(({ slug }) => ({ slug }));
}

async function resolve(params: Params["params"]) {
  const { lang, slug } = await params;
  if (!isLocale(lang)) notFound();
  const found = getPost(lang, slug);
  if (!found) notFound();
  return { locale: lang as Locale, ...found };
}

export async function generateMetadata({ params }: Params): Promise<Metadata> {
  const { locale, post } = await resolve(params);
  const { site } = getDictionary(locale);
  const title = `${post.title} · ${site.name}`;

  return {
    title,
    description: post.description,
    authors: [{ name: site.name }],
    alternates: {
      canonical: postHref(locale, post.slug),
      languages: { tr: postHref("tr", post.slug), en: postHref("en", post.slug) },
    },
    openGraph: {
      type: "article",
      title,
      description: post.description,
      siteName: site.name,
      locale: locale === "tr" ? "tr_TR" : "en_US",
      alternateLocale: locale === "tr" ? "en_US" : "tr_TR",
      publishedTime: post.date,
      authors: [site.name],
      section: post.category,
    },
  };
}

export default async function BlogPostPage({ params }: Params) {
  const { locale, post, index, prev, next, total } = await resolve(params);
  const t = getDictionary(locale);
  const { blog, site, nav } = t;
  const U = (text: string) => upper(text, locale);
  const minutes = readingMinutes(post);
  const date = formatDate(post.date, locale);

  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "BlogPosting",
    headline: post.title,
    description: post.description,
    inLanguage: locale === "tr" ? "tr-TR" : "en-US",
    datePublished: post.date,
    dateModified: post.date,
    articleSection: post.category,
    wordCount: wordCount(post),
    timeRequired: `PT${minutes}M`,
    url: postHref(locale, post.slug),
    mainEntityOfPage: postHref(locale, post.slug),
    image: post.screenshots.map((shot) => shot.src),
    author: {
      "@type": "Person",
      name: site.name,
      jobTitle: site.title,
      affiliation: { "@type": "CollegeOrUniversity", name: site.university },
    },
    publisher: { "@type": "Person", name: site.name },
    isPartOf: { "@type": "Blog", name: `${site.name} · Blog`, url: pageHref(locale, "blog") },
  };

  const meta = [
    { label: t.ui.scene, value: `${U(blog.postLabel)} ${pad2(index + 1)} / ${pad2(total)}` },
    { label: blog.byline, value: U(site.name) },
    { label: blog.publishedOn, value: <time dateTime={post.date}>{U(date)}</time> },
    { label: U(post.category), value: U(blog.readingTime.replace("{n}", String(minutes))) },
  ];

  const navLink = "group flex min-h-11 flex-col gap-4 py-10 transition-colors duration-(--dur-fast)";

  return (
    <ReadingProgress>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c") }}
      />
      <article lang={locale} aria-labelledby="yazi-basligi">
        <header className="frame pt-12 pb-16 xl:pt-20 xl:pb-24">
          <Link
            href={pageHref(locale, "blog")}
            className="type-label group inline-flex min-h-11 items-center gap-3 text-cream-muted transition-colors duration-(--dur-fast) hover:text-brass"
          >
            <ArrowLeft aria-hidden="true" className="size-4 transition-transform duration-(--dur-fast) group-hover:-translate-x-1 motion-reduce:transition-none" />
            {U(blog.allPosts)}
          </Link>

          <h1
            id="yazi-basligi"
            className="mt-10 max-w-[18ch] font-display text-[clamp(2.375rem,6.4vw,5.75rem)] leading-[0.94] font-bold tracking-[-0.015em] break-words [font-stretch:75%]"
          >
            {U(post.title)}
          </h1>

          <p className="mt-10 max-w-[48ch] font-serif text-[1.3125rem] leading-[1.5] text-cream-muted md:text-[1.5rem]">
            {post.dek}
          </p>

          {/* Künye şeridi */}
          <dl className="mt-12 grid grid-cols-2 border-t border-seam md:grid-cols-4">
            {meta.map(({ label, value }, i) => (
              <div key={i} className={`border-b border-seam py-4 pr-4 md:border-b-0 ${i > 0 ? "md:border-l md:pl-5" : ""} ${i % 2 === 1 ? "border-l pl-4 md:pl-5" : ""}`}>
                <dt className="type-timecode text-cream-muted">{U(label)}</dt>
                <dd className="type-timecode mt-2 text-cream">{value}</dd>
              </div>
            ))}
          </dl>
        </header>

        {/* Okuma modu: ışıklar kısılır. */}
        <div className="reading-enter border-y border-seam bg-wine py-16 md:py-24">
          <div className="frame">
            <PostBody post={post} locale={locale} figureLabel={blog.figure} abbr={t.about.abbreviations} />
          </div>
        </div>

        <footer className="frame pt-20 pb-24 xl:pt-28">
          <div className="mx-auto max-w-[65ch] text-center">
            <div aria-hidden="true" className="flex items-center gap-6">
              <span className="h-px flex-1 bg-seam" />
              <span className="h-2 w-2 bg-bordo" />
              <span className="h-px flex-1 bg-seam" />
            </div>
            <p className="type-display-lg mt-10">{U(blog.end)}</p>
            <p className="mx-auto mt-6 max-w-[48ch] text-cream-muted">{blog.endNote}</p>
            <CtaLink href={pageHref(locale, "iletisim")} variant="ghost" className="mt-4">
              {U(nav.contact)}
            </CtaLink>
          </div>

          <nav aria-label={blog.postNav} className="mt-20 grid border-t border-seam md:grid-cols-2">
            {prev ? (
              <Link href={postHref(locale, prev.slug)} rel="prev" className={navLink}>
                <span className="type-timecode inline-flex items-center gap-3 text-cream-muted">
                  <ArrowLeft aria-hidden="true" className="size-4 transition-transform duration-(--dur-fast) group-hover:-translate-x-1 motion-reduce:transition-none" />
                  {U(blog.prev)} · {pad2(index)}
                </span>
                <span className="type-heading max-w-[24ch] transition-colors duration-(--dur-fast) group-hover:text-brass">{prev.title}</span>
              </Link>
            ) : (
              <Link href={pageHref(locale, "blog")} className={navLink}>
                <span className="type-timecode inline-flex items-center gap-3 text-cream-muted">
                  <ArrowLeft aria-hidden="true" className="size-4 transition-transform duration-(--dur-fast) group-hover:-translate-x-1 motion-reduce:transition-none" />
                  {U(blog.indexLabel)}
                </span>
                <span className="type-heading transition-colors duration-(--dur-fast) group-hover:text-brass">{blog.allPosts}</span>
              </Link>
            )}
            {next ? (
              <Link
                href={postHref(locale, next.slug)}
                rel="next"
                className={`${navLink} border-t border-seam md:items-end md:border-t-0 md:border-l md:pl-8 md:text-right`}
              >
                <span className="type-timecode inline-flex items-center gap-3 text-cream-muted">
                  {U(blog.next)} · {pad2(index + 2)}
                  <ArrowRight aria-hidden="true" className="size-4 transition-transform duration-(--dur-fast) group-hover:translate-x-1 motion-reduce:transition-none" />
                </span>
                <span className="type-heading max-w-[24ch] transition-colors duration-(--dur-fast) group-hover:text-brass">{next.title}</span>
              </Link>
            ) : (
              <Link
                href={pageHref(locale, "blog")}
                className={`${navLink} border-t border-seam md:items-end md:border-t-0 md:border-l md:pl-8 md:text-right`}
              >
                <span className="type-timecode inline-flex items-center gap-3 text-cream-muted">
                  {U(blog.indexLabel)}
                  <ArrowRight aria-hidden="true" className="size-4 transition-transform duration-(--dur-fast) group-hover:translate-x-1 motion-reduce:transition-none" />
                </span>
                <span className="type-heading transition-colors duration-(--dur-fast) group-hover:text-brass">{blog.allPosts}</span>
              </Link>
            )}
          </nav>
        </footer>
      </article>
    </ReadingProgress>
  );
}
