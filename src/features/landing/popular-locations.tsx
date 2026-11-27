import { Suspense } from "react";
import Link from "next/link";
import { connection } from "next/server";
import { MapPin } from "lucide-react";
import { SectionHeader } from "@/components/marketplace/section-header";
import { SectionLoading } from "@/components/marketplace/section-state";
import { Skeleton } from "@/components/ui/skeleton";
import { formatCount } from "@/lib/format";
import { getPopularLocations } from "@/services/catalog";
import { LandingSection, loadSection } from "./section";

const ID = "locations";
const TITLE = "Popular rental locations";
const LIMIT = 6;
const LIST = "grid grid-cols-1 gap-3 min-[420px]:grid-cols-2 md:grid-cols-3 xl:grid-cols-6";
const CHIP = "flex min-h-18 items-center gap-3 rounded-[var(--radius-card)] border border-line bg-surface px-4 py-3";

export function cityHref(city: string) {
  return `/rentals?${new URLSearchParams({ city })}`;
}

function Header() {
  return <SectionHeader id={`${ID}-title`} title={TITLE} description="Cities with the most rentals" />;
}

/** Non-essential section: hidden when empty or unavailable (ui-contract states table). */
async function Content() {
  await connection();
  const result = await loadSection(ID, () => getPopularLocations(LIMIT));
  if (!result.ok || result.data.length === 0) return null;
  return (
    <LandingSection id={ID}>
      <Header />
      <ul className={LIST}>
        {result.data.map((location) => (
          <li key={location.city}>
            <Link
              href={cityHref(location.city)}
              className={`${CHIP} group transition-[transform,box-shadow,border-color] duration-300 ease-[var(--ease-out-soft)] hover:-translate-y-1 hover:border-transparent hover:shadow-[var(--shadow-pop)]`}
            >
              <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-primary-soft text-primary transition-colors duration-300 group-hover:bg-navy group-hover:text-white">
                <MapPin aria-hidden="true" className="size-4" />
              </span>
              <span className="min-w-0">
                <span className="block truncate text-sm font-bold text-ink">{location.city}</span>
                <span className="block text-sm text-muted">
                  {formatCount(location.listingCount)} {location.listingCount === 1 ? "rental" : "rentals"}
                </span>
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </LandingSection>
  );
}

function Loading() {
  return (
    <LandingSection id={ID}>
      <Header />
      <SectionLoading label="popular locations">
        <ul className={LIST}>
          {Array.from({ length: LIMIT }, (_, index) => (
            <li key={index} className={CHIP}>
              <Skeleton className="size-10 shrink-0 rounded-xl" />
              <div className="w-full">
                <Skeleton className="h-5 w-2/3" />
                <Skeleton className="mt-0.5 h-5 w-1/2" />
              </div>
            </li>
          ))}
        </ul>
      </SectionLoading>
    </LandingSection>
  );
}

/** "Popular rental locations" (FR-014): cities with counts, each links to browse by city. */
export function PopularLocations() {
  return (
    <Suspense fallback={<Loading />}>
      <Content />
    </Suspense>
  );
}
