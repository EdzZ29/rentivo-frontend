import Link from "next/link";
import { ArrowRight } from "lucide-react";

interface SectionHeaderProps {
  /** Id of the heading (referenced by the section's `aria-labelledby`). */
  id: string;
  title: string;
  description?: string;
  href?: string;
  linkLabel?: string;
}

/** Section title row with an optional "See all" link. */
export function SectionHeader({ id, title, description, href, linkLabel = "See all" }: SectionHeaderProps) {
  return (
    <div className="mb-6 flex items-end justify-between gap-4 sm:mb-8">
      <div className="min-w-0">
        <h2 id={id} className="text-2xl font-bold text-ink sm:text-3xl lg:text-[2.125rem]">
          {title}
        </h2>
        {description && <p className="mt-1.5 text-sm text-muted sm:text-base">{description}</p>}
      </div>
      {href && (
        <Link
          href={href}
          className="group/link inline-flex h-10 shrink-0 items-center gap-1.5 rounded-full border border-line bg-surface px-4 text-sm font-semibold text-ink transition-colors hover:border-navy hover:bg-navy hover:text-white"
        >
          {linkLabel}
          <span className="sr-only"> — {title}</span>
          <ArrowRight aria-hidden="true" className="size-4 transition-transform group-hover/link:translate-x-0.5" />
        </Link>
      )}
    </div>
  );
}
