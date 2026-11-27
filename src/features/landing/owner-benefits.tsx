import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { OWNER_BENEFITS } from "./content";
import { LandingSection } from "./section";

/** "For owners and businesses" (FR-019): benefits + "Become a provider". */
export function OwnerBenefits() {
  return (
    <LandingSection id="owners">
      <div className="grid gap-8 rounded-[var(--radius-hero)] bg-navy p-6 text-white sm:p-12 lg:grid-cols-[1fr_1.4fr] lg:items-center">
        <div>
          <p className="text-sm font-semibold text-primary-soft">For owners and businesses</p>
          <h2 id="owners-title" className="mt-2 text-3xl font-extrabold sm:text-4xl">
            Earn from what you already own
          </h2>
          <p className="mt-3 text-base text-white/80">
            List vehicles, properties, gadgets and equipment and rent them to verified customers on
            your terms.
          </p>
          <Link
            href="/become-a-provider"
            className="group mt-7 inline-flex h-12 items-center gap-2 rounded-full bg-surface px-6 text-sm font-bold text-navy transition-colors hover:bg-primary-soft"
          >
            Become a provider
            <ArrowRight aria-hidden="true" className="size-4 transition-transform group-hover:translate-x-0.5" />
          </Link>
        </div>
        <ul className="grid gap-4 sm:grid-cols-2">
          {OWNER_BENEFITS.map((benefit) => (
            <li key={benefit.title} className="rounded-2xl border border-white/15 bg-white/[0.04] p-5 transition-colors duration-300 hover:bg-white/[0.08]">
              <benefit.icon aria-hidden="true" className="size-6 text-primary-soft" />
              <h3 className="mt-3 font-semibold">{benefit.title}</h3>
              <p className="mt-1 text-sm text-white/80">{benefit.text}</p>
            </li>
          ))}
        </ul>
      </div>
    </LandingSection>
  );
}
