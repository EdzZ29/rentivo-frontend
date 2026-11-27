import Image from "next/image";
import Link from "next/link";
import mark from "../../../public/brand/rentivo-mark.png";

interface LogoProps {
  /** Mark size in px (the wordmark scales with it). */
  size?: number;
  /** Show "Rentivo" next to the mark. */
  withWordmark?: boolean;
  /** Wrap in a link (default: home). Pass null for a plain logo. */
  href?: string | null;
  className?: string;
}

/** The Rentivo logo: brand mark + wordmark. Default logo for every page (sdd/design-references/brand.md). */
export function Logo({ size = 32, withWordmark = true, href = "/", className = "" }: LogoProps) {
  const content = (
    <span className={`inline-flex items-center gap-2.5 ${className}`}>
      <Image
        src={mark}
        alt={withWordmark ? "" : "Rentivo"}
        width={size}
        height={size}
        priority
        className="shrink-0"
      />
      {withWordmark && (
        <span className="font-bold tracking-tight text-[color:var(--hdr-fg,var(--color-navy))]" style={{ fontSize: Math.round(size * 0.6) }}>
          Rentivo
        </span>
      )}
    </span>
  );
  if (href === null) return content;
  return (
    <Link href={href} aria-label="Rentivo home" className="inline-flex rounded-lg">
      {content}
    </Link>
  );
}
