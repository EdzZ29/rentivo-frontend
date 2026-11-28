import Link from "next/link";
import { MapPin, Star } from "lucide-react";
import { Skeleton } from "@/components/ui/skeleton";
import type { ListingBadge, ListingCard as ListingCardData } from "@/lib/api/types";
import { formatDistance, formatMoney, formatRating, unitLabel } from "@/lib/format";
import { CardImage } from "./card-image";

/** Shared sizes so the skeleton matches the card exactly (no layout shift). */
export const LISTING_CARD_SIZES = {
  image: "aspect-[4/3]",
  /** Responsive `sizes` for rails: ~80% of the viewport on phones, 4 columns on laptops. */
  imageSizes: "(min-width: 1280px) 296px, (min-width: 1024px) 25vw, (min-width: 640px) 45vw, 80vw",
} as const;

/** Badges shown on the landing page; AVAILABLE_NOW carries no signal here (data-model.md). */
const BADGE_LABELS: Partial<Record<ListingBadge, string>> = {
  FEATURED: "Featured",
  LAST_UNIT: "Last unit",
};

interface ListingCardProps {
  listing: ListingCardData;
  /** Preload the image (first card above the fold only). */
  preload?: boolean;
}

/** Rental card (FR-013; design: sdd/design-references/browse.md). The whole card links to the detail page. */
export function ListingCard({ listing, preload }: ListingCardProps) {
  const badges = listing.badges.map((badge) => BADGE_LABELS[badge]).filter(Boolean) as string[];
  const isNew = listing.reviewCount === 0;
  const place = [listing.area, listing.city].filter(Boolean).join(", ");
  // With a location search the distance leads (browse FR-007).
  const location = listing.distanceMeters != null ? `${formatDistance(listing.distanceMeters)} · ${place}` : place;

  const rating = isNew ? (
    <span className="font-semibold text-ink">New</span>
  ) : (
    <>
      <span aria-hidden="true">
        <span className="font-semibold text-ink">{formatRating(listing.rating)}</span> ({listing.reviewCount})
      </span>
      <span className="sr-only">
        Rated {formatRating(listing.rating)} out of 5 from {listing.reviewCount} reviews
      </span>
    </>
  );

  // Design: sdd/design-references/landing-modern.md — big rounded image tile, text below, lift on hover.
  return (
    <article className="group relative flex h-full flex-col rounded-[var(--radius-card)] transition-transform duration-300 ease-[var(--ease-out-soft)] hover:-translate-y-1 has-[a:focus-visible]:outline-2 has-[a:focus-visible]:outline-offset-4 has-[a:focus-visible]:outline-primary">
      <div
        className={`relative ${LISTING_CARD_SIZES.image} overflow-hidden rounded-[var(--radius-card)] bg-surface ring-1 ring-line transition-shadow duration-300 group-hover:shadow-[var(--shadow-pop)]`}
      >
        <CardImage
          src={listing.image.url}
          alt={listing.image.alt || listing.title}
          sizes={LISTING_CARD_SIZES.imageSizes}
          preload={preload}
        />
        {badges.length > 0 && (
          <ul className="absolute top-3 left-3 flex flex-wrap gap-1.5">
            {badges.map((label) => (
              <li
                key={label}
                className="rounded-full bg-navy px-2.5 py-1 text-xs font-semibold text-white shadow-[var(--shadow-card)]"
              >
                {label}
              </li>
            ))}
          </ul>
        )}
      </div>

      <div className="mt-3.5 flex min-w-0 flex-1 flex-col px-0.5">
        <div className="flex items-start justify-between gap-3">
          <h3 className="min-w-0 truncate text-base font-bold text-ink" title={listing.title}>
            <Link
              href={`/rentals/${listing.slug}`}
              className="after:absolute after:inset-0 after:rounded-[var(--radius-card)] focus-visible:outline-none"
            >
              {listing.title}
            </Link>
          </h3>
          <p className="flex shrink-0 items-center gap-1 pt-0.5 text-sm text-muted">
            <Star aria-hidden="true" className="size-4 fill-star text-star" />
            {rating}
          </p>
        </div>
        {listing.subtitle && <p className="mt-0.5 truncate text-sm text-muted">{listing.subtitle}</p>}

        <div className="mt-auto flex items-end justify-between gap-2 pt-2.5">
          <p className="flex min-w-0 items-center gap-1 text-sm text-muted">
            <MapPin aria-hidden="true" className="size-4 shrink-0" />
            <span className="truncate">{location}</span>
          </p>
          <p className="shrink-0 text-sm text-muted">
            <span className="text-base font-bold text-ink">{formatMoney(listing.price.price)}</span> /{" "}
            {unitLabel(listing.price.unit)}
          </p>
        </div>
      </div>
    </article>
  );
}

/** Loading placeholder with the card's exact dimensions. */
export function ListingCardSkeleton() {
  return (
    <div className="flex h-full flex-col">
      <Skeleton className={`${LISTING_CARD_SIZES.image} w-full rounded-[var(--radius-card)]`} />
      <div className="mt-3.5 flex flex-col px-0.5">
        <div className="flex justify-between gap-3">
          <Skeleton className="h-6 w-2/3" />
          <Skeleton className="h-5 w-14" />
        </div>
        <Skeleton className="mt-0.5 h-5 w-1/2" />
        <div className="flex justify-between gap-2 pt-2.5">
          <Skeleton className="h-5 w-24" />
          <Skeleton className="h-6 w-20" />
        </div>
      </div>
    </div>
  );
}
