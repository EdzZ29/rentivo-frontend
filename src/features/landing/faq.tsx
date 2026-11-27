import { ChevronDown } from "lucide-react";
import { SectionHeader } from "@/components/marketplace/section-header";
import { FAQ } from "./content";
import { LandingSection } from "./section";

/**
 * "Frequently asked questions" (FR-022): native `<details>`/`<summary>` styled as an accordion —
 * keyboard (Enter/Space) and screen-reader operable, readable without JavaScript.
 */
export function Faq() {
  return (
    <LandingSection id="faq">
      <div className="grid gap-8 lg:grid-cols-[1fr_2fr]">
        <div className="self-start lg:sticky lg:top-24">
          <SectionHeader
            id="faq-title"
            title="Frequently asked questions"
            description="Payments, deposits, cancellations, safety and more"
          />
        </div>
        <div className="divide-y divide-line overflow-hidden rounded-[var(--radius-card)] border border-line bg-surface">
          {FAQ.map((item) => (
            <details key={item.question} className="group">
              <summary className="flex min-h-14 cursor-pointer list-none items-center justify-between gap-4 px-5 py-4 text-left font-semibold text-ink transition-colors hover:bg-subtle sm:px-6 [&::-webkit-details-marker]:hidden">
                <span>{item.question}</span>
                <ChevronDown
                  aria-hidden="true"
                  className="size-5 shrink-0 text-muted transition-transform group-open:rotate-180"
                />
              </summary>
              <p className="px-5 pb-5 text-sm leading-relaxed text-muted animate-in fade-in slide-in-from-top-1 duration-300 sm:px-6">{item.answer}</p>
            </details>
          ))}
        </div>
      </div>
    </LandingSection>
  );
}
