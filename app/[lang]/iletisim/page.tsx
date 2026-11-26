import { JsonLd } from "@/components/JsonLd";
import { bcp47, ids, personNode } from "@/lib/seo";
import { absoluteUrl } from "@/lib/site-url";
import { ContactDetails } from "@/components/contact/ContactDetails";
import { ContactForm } from "@/components/contact/ContactForm";
import { Reveal } from "@/components/motion/Reveal";
import { PageIntro } from "@/components/PageIntro";
import { getDictionary, upper } from "@/lib/i18n";
import { pageMetadata, resolveLocale, type LangParams } from "@/lib/page";
import { pageHref } from "@/lib/routes";

export function generateMetadata({ params }: LangParams) {
  return pageMetadata(params, "contact");
}

export default async function ContactPage({ params }: LangParams) {
  const locale = await resolveLocale(params);
  const { contact, meta } = getDictionary(locale);
  const { form } = contact;
  const U = (text: string) => upper(text, locale);

  const url = absoluteUrl(pageHref(locale, "iletisim"));
  const jsonLd = [{
    "@type": "ContactPage",
    "@id": `${url}#webpage`,
    url,
    name: meta.contact.title,
    description: meta.contact.description,
    inLanguage: bcp47(locale),
    isPartOf: { "@id": ids.website },
    mainEntity: {
      ...personNode(locale),
      email: `mailto:${contact.email}`,
      affiliation: {
        "@type": "CollegeOrUniversity",
        name: contact.address.organization,
        telephone: contact.phone,
        address: {
          "@type": "PostalAddress",
          streetAddress: contact.address.street,
          addressLocality: "Konyaaltı",
          addressRegion: "Antalya",
          postalCode: "07058",
          addressCountry: "TR",
        },
        hasMap: contact.mapsHref,
      },
      contactPoint: {
        "@type": "ContactPoint",
        contactType: locale === "tr" ? "kişisel iletişim" : "personal contact",
        email: contact.email,
        telephone: contact.phone,
        availableLanguage: ["Turkish", "English"],
      },
    },
  }];

  return (
    <>
      <JsonLd nodes={jsonLd} />
      <PageIntro locale={locale} page="contact" />

      <section aria-label={contact.infoLabel} className="frame pb-24 xl:pb-40">
        <div className="grid gap-y-16 md:grid-cols-8 md:gap-x-6 xl:grid-cols-12">
          <Reveal className="md:col-span-3 xl:col-span-4">
            <ContactDetails
              address={contact.address}
              mapsHref={contact.mapsHref}
              phone={contact.phone}
              phoneHref={contact.phoneHref}
              email={contact.email}
              labels={{
                info: contact.infoLabel,
                address: U(contact.addressLabel),
                maps: contact.mapsLabel,
                phone: U(contact.phoneLabel),
                phoneNote: contact.phoneNote,
                email: U(contact.emailLabel),
                copy: U(contact.copy),
                copied: U(contact.copied),
                copyFailed: U(contact.copyFailed),
                copyAria: contact.copyAria,
                copiedAnnounce: contact.copiedAnnounce,
                noteSlate: U(contact.note.slate),
                noteTitle: contact.note.title,
                noteText: contact.note.text,
                fromVision: U(contact.note.fromVision),
              }}
            />
          </Reveal>

          <Reveal className="md:col-span-5 xl:col-span-7 xl:col-start-6" delay={0.12}>
            <ContactForm
              email={contact.email}
              labels={{
                title: form.title,
                requiredHint: U(form.requiredHint),
                fields: {
                  name: U(form.fields.name),
                  email: U(form.fields.email),
                  subject: U(form.fields.subject),
                  message: U(form.fields.message),
                },
                submit: U(form.submit),
                sending: U(form.sending),
                reset: U(form.reset),
                errorSummary: form.errorSummary,
                messageCount: form.messageCount,
                errors: form.errors,
                success: { title: U(form.success.title), text: form.success.text, again: U(form.success.again) },
                previewTitle: U(form.previewTitle),
                previewText: form.previewText,
                previewMailto: U(form.previewMailto),
                failure: form.failure,
                mailtoFallback: form.mailtoFallback,
              }}
            />
          </Reveal>
        </div>
      </section>
    </>
  );
}
