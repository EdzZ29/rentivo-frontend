import { Suspense } from "react";
import { connection } from "next/server";
import { ListingCard, ListingCardSkeleton } from "@/components/marketplace/listing-card";
import { SectionHeader } from "@/components/marketplace/section-header";
import { SectionLoading, SectionState, loadErrorTitle } from "@/components/marketplace/section-state";
import type { ListingCard as ListingCardData } from "@/lib/api/types";
import { getFeaturedListings, getRecentListings, getRecommendedListings } from "@/services/catalog";
import { LandingSection, loadSection } from "./section";

const LIMIT = 8;

/**
 * Card row: horizontal scroll with snap on small screens (the next card peeks in as the
 * affordance), a 4-column grid from laptop width (FR-026).
 */
const ROW =
  "-mx-4 flex snap-x snap-mandatory gap-4 overflow-x-auto px-4 pb-2 scroll-px-4 sm:-mx-6 sm:px-6 sm:scroll-px-6 lg:mx-0 lg:grid lg:grid-cols-4 lg:overflow-visible lg:px-0 lg:pb-0";
const ITEM = "w-[78%] max-w-80 shrink-0 snap-start sm:w-[45%] lg:w-auto lg:max-w-none";

interface RailConfig {
  id: string;
  title: string;
  description: string;
  /** "See all" target on the browse page (contracts/ui-contract.md). */
  href: string;
  /** Lower-case name used in loading/error messages. */
  label: string;
  load: (limit: number) => Promise<ListingCardData[]>;
  /** Preload the first card image (first rail only — likely above the fold on desktop). */
  preloadFirst?: boolean;
}

export const RAILS = {
  featured: {
    id: "featured",
    title: "Featured rentals",
    description: "Hand-picked rentals from verified providers",
    href: "/rentals",
    label: "featured rentals",
    load: getFeaturedListings,
    preloadFirst: true,
  },
  recommended: {
    id: "recommended",
    title: "Recommended for you",
    description: "Top-rated rentals available now",
    href: "/rentals?sort=-rating",
    label: "recommended rentals",
    load: getRecommendedListings,
  },
  recent: {
    id: "recent",
    title: "Recently added",
    description: "The newest rentals on Rentivo",
    href: "/rentals?sort=-publishedAt",
    label: "recently added rentals",
    load: getRecentListings,
  },
} satisfies Record<string, RailConfig>;

function Header({ rail }: { rail: RailConfig }) {
  return <SectionHeader id={`${rail.id}-title`} title={rail.title} description={rail.description} href={rail.href} />;
}

async function Content({ rail }: { rail: RailConfig }) {
  await connection();
  const result = await loadSection(rail.id, () => rail.load(LIMIT));
  let body;
  if (!result.ok) {
    body = <SectionState kind="error" title={loadErrorTitle(rail.label)} />;
  } else if (result.data.length === 0) {
    body = <SectionState kind="empty" title="New rentals are on the way" message="Check back soon or browse every rental." />;
  } else {
    body = (
      <ul className={ROW}>
        {result.data.slice(0, LIMIT).map((listing, index) => (
          <li key={listing.id} className={ITEM}>
            <ListingCard listing={listing} preload={rail.preloadFirst && index === 0} />
          </li>
        ))}
      </ul>
    );
  }
  return body;
}

function Loading({ rail }: { rail: RailConfig }) {
  return (
    <SectionLoading label={rail.label}>
      <ul className={ROW}>
        {Array.from({ length: 4 }, (_, index) => (
          <li key={index} className={ITEM}>
            <ListingCardSkeleton />
          </li>
        ))}
      </ul>
    </SectionLoading>
  );
}

/** Featured / Recommended / Recently added (FR-012): up to 8 cards in the catalog's order. */
export function ListingRail({ rail }: { rail: RailConfig }) {
  return (
    <LandingSection id={rail.id}>
      <Header rail={rail} />
      <Suspense fallback={<Loading rail={rail} />}>
        <Content rail={rail} />
      </Suspense>
    </LandingSection>
  );
}
