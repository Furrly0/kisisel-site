import { jsonLdString } from "@/lib/seo";

/** schema.org `@graph` çıktısı; düğümler `@id` ile birbirine bağlanır. */
export function JsonLd({ nodes }: { nodes: object[] }) {
  return <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLdString(...nodes) }} />;
}
