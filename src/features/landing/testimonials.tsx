import { Quote } from "lucide-react";
import { SectionHeader } from "@/components/marketplace/section-header";
import { initials } from "@/lib/format";
import { TESTIMONIALS } from "./content";
import { LandingSection } from "./section";

/** "What people say" (FR-021): early-user stories — no ratings, no verified-booking claims. */
export function Testimonials() {
  return (
    <LandingSection id="testimonials" tone="surface">
      <SectionHeader id="testimonials-title" title="What people say" description="Stories from early users" />
      <ul className="grid gap-4 md:grid-cols-3">
        {TESTIMONIALS.map((story) => (
          <li key={story.name}>
            <figure className="flex h-full flex-col rounded-[var(--radius-card)] bg-canvas p-6">
              <Quote aria-hidden="true" className="size-6 text-primary" />
              <blockquote className="mt-3 flex-1 text-base text-ink">“{story.quote}”</blockquote>
              <figcaption className="mt-5 flex items-center gap-3">
                <span
                  aria-hidden="true"
                  className="flex size-11 items-center justify-center rounded-full bg-navy text-sm font-bold text-white"
                >
                  {initials(story.name)}
                </span>
                <span className="text-sm">
                  <span className="block font-semibold text-ink">{story.name}</span>
                  <span className="block text-muted">
                    {story.role}, {story.city}
                  </span>
                </span>
              </figcaption>
            </figure>
          </li>
        ))}
      </ul>
    </LandingSection>
  );
}
