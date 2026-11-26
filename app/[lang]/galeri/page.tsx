import { GalleryExhibit } from "@/components/gallery/GalleryExhibit";
import { PageIntro } from "@/components/PageIntro";
import { resolveGallery } from "@/lib/assets";
import { getDictionary, upper } from "@/lib/i18n";
import { pageMetadata, resolveLocale, type LangParams } from "@/lib/page";
import { pageHref } from "@/lib/routes";

export function generateMetadata({ params }: LangParams) {
  return pageMetadata(params, "gallery");
}

export default async function GalleryPage({ params }: LangParams) {
  const locale = await resolveLocale(params);
  const t = getDictionary(locale);
  const { gallery, meta, site } = t;
  const frames = resolveGallery(gallery.items);

  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "ImageGallery",
    name: meta.gallery.title,
    description: meta.gallery.description,
    inLanguage: locale === "tr" ? "tr-TR" : "en-US",
    url: pageHref(locale, "galeri"),
    author: { "@type": "Person", name: site.name },
    // Yalnızca gerçekten var olan görseller listelenir.
    associatedMedia: frames
      .filter((frame) => frame.src)
      .map((frame) => ({ "@type": "ImageObject", contentUrl: frame.src, name: frame.alt, caption: frame.caption })),
  };

  const U = (text: string) => upper(text, locale);

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c") }}
      />
      <PageIntro locale={locale} page="gallery" />
      <section aria-label={gallery.listLabel} className="frame pb-24 xl:pb-40">
        <GalleryExhibit
          frames={frames}
          labels={{
            frame: U(gallery.frameLabel),
            pending: U(gallery.pending),
            list: gallery.listLabel,
            open: gallery.open,
            close: U(gallery.close),
            prev: gallery.prev,
            next: gallery.next,
            lightbox: gallery.lightboxLabel,
            hint: U(gallery.hint),
          }}
        />
      </section>
    </>
  );
}
