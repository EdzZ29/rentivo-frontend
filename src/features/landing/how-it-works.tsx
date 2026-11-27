import { SectionHeader } from "@/components/marketplace/section-header";
import { HOW_IT_WORKS } from "./content";
import { LandingSection } from "./section";

/** "How Rentivo works" (FR-018): numbered steps with icons. Anchor: `/#how-it-works`. */
export function HowItWorks() {
  return (
    <LandingSection id="how-it-works" tone="surface">
      <SectionHeader
        id="how-it-works-title"
        title="How Rentivo works"
        description="From search to return in four simple steps"
      />
      <ol className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {HOW_IT_WORKS.map((step, index) => (
          <li key={step.title} className="rounded-[var(--radius-card)] bg-canvas p-6 transition-transform duration-300 ease-[var(--ease-out-soft)] hover:-translate-y-1">
            <div className="flex items-center gap-3">
              <span className="flex size-12 items-center justify-center rounded-2xl bg-navy text-white">
                <step.icon aria-hidden="true" className="size-6" />
              </span>
              <span className="text-sm font-bold text-primary">Step {index + 1}</span>
            </div>
            <h3 className="mt-5 text-lg font-bold text-ink">{step.title}</h3>
            <p className="mt-1 text-sm text-muted">{step.text}</p>
          </li>
        ))}
      </ol>
    </LandingSection>
  );
}
