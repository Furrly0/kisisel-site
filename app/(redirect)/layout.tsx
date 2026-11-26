import { fontVariables } from "@/lib/fonts";
import type { Metadata } from "next";
import { SITE_URL } from "@/lib/site-url";
import "../globals.css";

export const metadata: Metadata = { metadataBase: new URL(SITE_URL) };

export default function RedirectLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="tr" className={fontVariables}>
      <body>{children}</body>
    </html>
  );
}
