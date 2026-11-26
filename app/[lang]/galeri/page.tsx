import { JsonLd } from "@/components/JsonLd";
import { bcp47, ids, personNode } from "@/lib/seo";
import { absoluteUrl } from "@/lib/site-url";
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
  const { gallery, meta } = t;
  const frames = resolveGallery(gallery.items);

  const url = absoluteUrl(pageHref(locale, "galeri"));
  const jsonLd = [
    personNode(locale),
    {
      "@type": "ImageGallery",
      "@id": `${url}#webpage`,
      url,
      name: meta.gallery.title,
      description: meta.gallery.description,
      inLanguage: bcp47(locale),
      isPartOf: { "@id": ids.website },
      author: { "@id": ids.person },
      // Yalnızca gerçekten var olan görseller listelenir.
      associatedMedia: frames
        .filter((frame) => frame.src)
        .map((frame) => ({
          "@type": "ImageObject",
          contentUrl: absoluteUrl(frame.src!),
          name: frame.title,
          description: frame.alt,
          caption: frame.caption,
          creator: { "@id": ids.person },
        })),
    },
  ];

  const U = (text: string) => upper(text, locale);

  return (
    <>
      <JsonLd nodes={jsonLd} />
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
