import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { AFFILIATE_POINTS } from "./content";
import { LandingSection } from "./section";

/** "Affiliate program" (FR-020): earn commissions by referring customers and providers. */
export function AffiliatePromo() {
  return (
    <LandingSection id="affiliates">
      <div className="grid gap-8 rounded-[var(--radius-hero)] bg-primary-soft p-6 sm:p-12 lg:grid-cols-[1fr_1.4fr] lg:items-center">
        <div>
          <p className="text-sm font-semibold text-primary">Affiliate program</p>
          <h2 id="affiliates-title" className="mt-2 text-3xl font-extrabold text-navy sm:text-4xl">
            Share Rentivo, earn commissions
          </h2>
          <p className="mt-3 text-base text-ink">
            Creators, communities and partners earn a commission when the customers and providers they refer
            complete bookings.
          </p>
          <Link
            href="/affiliates"
            className="group mt-7 inline-flex h-12 items-center gap-2 rounded-full bg-navy px-6 text-sm font-bold text-white transition-colors hover:bg-primary"
          >
            Join the affiliate program
            <ArrowRight aria-hidden="true" className="size-4 transition-transform group-hover:translate-x-0.5" />
          </Link>
        </div>
        <ul className="grid gap-4 sm:grid-cols-3">
          {AFFILIATE_POINTS.map((point) => (
            <li key={point.title} className="rounded-2xl bg-surface p-5 transition-transform duration-300 ease-[var(--ease-out-soft)] hover:-translate-y-1">
              <point.icon aria-hidden="true" className="size-6 text-primary" />
              <h3 className="mt-3 font-semibold text-ink">{point.title}</h3>
              <p className="mt-1 text-sm text-muted">{point.text}</p>
            </li>
          ))}
        </ul>
      </div>
    </LandingSection>
  );
}
