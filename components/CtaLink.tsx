import { ArrowRight } from "lucide-react";
import Link from "next/link";

type Props = { href: string; children: React.ReactNode; variant?: "primary" | "ghost"; className?: string };

/** Birincil: kobalt dolgu, köşesiz. Ghost: electric alt çizgi. İkisinde de ok hover'da 4px kayar. */
export function CtaLink({ href, children, variant = "primary", className = "" }: Props) {
  const base =
    "group type-label inline-flex min-h-11 items-center gap-3 transition-colors duration-(--dur-fast)";
  const look =
    variant === "primary"
      ? "bg-cobalt px-7 py-[18px] text-bone hover:bg-cobalt-deep"
      : "link-signal py-[18px] text-bone";

  return (
    <Link href={href} className={`${base} ${look} ${className}`}>
      {children}
      <ArrowRight
        aria-hidden="true"
        className="size-4 transition-transform duration-(--dur-fast) group-hover:translate-x-1 motion-reduce:transition-none"
      />
    </Link>
  );
}
