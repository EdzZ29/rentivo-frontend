import type { ReactNode } from "react";
import { isApiError } from "@/lib/api/errors";
import { cn } from "@/lib/utils";
import { Reveal } from "@/components/shared/reveal";

/** Page width container shared by landing sections. */
export const CONTAINER = "mx-auto w-full max-w-7xl px-4 sm:px-6 lg:px-8";

interface LandingSectionProps {
  /** Anchor id (`/#faq`); the heading id is `${id}-title`. */
  id: string;
  children: ReactNode;
  className?: string;
  /** Visual band: page canvas (default) or white surface. */
  tone?: "canvas" | "surface";
}

export function LandingSection({ id, children, className, tone = "canvas" }: LandingSectionProps) {
  return (
    <section
      id={id}
      aria-labelledby={`${id}-title`}
      className={cn("scroll-mt-20 py-12 sm:py-20", tone === "surface" && "bg-surface", className)}
    >
      <Reveal className={CONTAINER}>{children}</Reveal>
    </section>
  );
}

export type Loaded<T> = { ok: true; data: T } | { ok: false };

/**
 * Runs a cached catalog read for one section. Any thrown error becomes `{ ok: false }` so the
 * section renders its own error state (FR-016). The API client already logged API failures
 * (code, traceId); anything else is logged here. Failures are never cached (research R4).
 */
export async function loadSection<T>(section: string, load: () => Promise<T>): Promise<Loaded<T>> {
  try {
    return { ok: true, data: await load() };
  } catch (error) {
    if (!isApiError(error)) {
      console.error("[landing] section failed", { section, error: error instanceof Error ? error.name : "unknown" });
    }
    return { ok: false };
  }
}
