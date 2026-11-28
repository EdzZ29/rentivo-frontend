import Link from "next/link";
import { BadgeCheck, ChevronRight, MapPin, Star, Tag } from "lucide-react";
import type { ListingBadge, ListingCard as ListingCardData } from "@/lib/api/types";
import { formatDistance, formatMoney, formatRating, unitLabel } from "@/lib/format";
import { CardImage } from "./card-image";

const BADGES: Partial<Record<ListingBadge, { label: string; className: string }>> = {
  FEATURED: { label: "Featured", className: "bg-primary-soft text-primary" },
  LAST_UNIT: { label: "Last unit", className: "bg-rose-600 text-white" },
  AVAILABLE_NOW: { label: "Available now", className: "bg-emerald-50 text-emerald-700" },
};

/**
 * One rental as a wide row (browse list view; design reference: car-rental results list): photo,
 * title and spec line, location and provider, rating, then price and "View details".
 */
export function ListingRow({ listing, preload }: { listing: ListingCardData; preload?: boolean }) {
  const place = [listing.area, listing.city].filter(Boolean).join(", ");
  const location = listing.distanceMeters != null ? `${formatDistance(listing.distanceMeters)} · ${place}` : place;
  const badges = listing.badges.map((badge) => BADGES[badge]).filter((badge) => badge !== undefined);
  const href = `/rentals/${listing.slug}`;

  return (
    <article className="group relative grid gap-4 rounded-[var(--radius-card)] border border-line bg-surface p-4 transition-shadow hover:shadow-[var(--shadow-pop)] has-[a:focus-visible]:outline-2 has-[a:focus-visible]:outline-offset-2 has-[a:focus-visible]:outline-primary sm:grid-cols-[13rem_minmax(0,1fr)] sm:p-5 lg:grid-cols-[13rem_minmax(0,1fr)_11rem]">
      <div className="relative aspect-[4/3] overflow-hidden rounded-xl bg-subtle">
        <CardImage
          src={listing.image.url}
          alt={listing.image.alt || listing.title}
          sizes="(min-width: 640px) 208px, 90vw"
          preload={preload}
        />
      </div>

      <div className="flex min-w-0 flex-col">
        {badges.length > 0 && (
          <ul className="mb-1.5 flex flex-wrap gap-1.5">
            {badges.map((badge) => (
              <li key={badge.label} className={`rounded-md px-2 py-0.5 text-xs font-semibold ${badge.className}`}>
                {badge.label}
              </li>
            ))}
          </ul>
        )}
        <p className="text-xs font-semibold tracking-wide text-muted uppercase">{listing.category.name}</p>
        <h3 className="mt-0.5 text-lg font-bold text-ink">
          <Link href={href} className="after:absolute after:inset-0 after:rounded-[var(--radius-card)] focus-visible:outline-none">
            {listing.title}
          </Link>
        </h3>
        {listing.subtitle && (
          <p className="mt-1.5 flex items-center gap-1.5 text-sm text-ink">
            <Tag aria-hidden="true" className="size-4 shrink-0 text-muted" />
            <span className="truncate">{listing.subtitle}</span>
          </p>
        )}
        <p className="mt-1 flex items-center gap-1.5 text-sm text-ink">
          <MapPin aria-hidden="true" className="size-4 shrink-0 text-muted" />
          <span className="truncate">{location}</span>
        </p>

        <div className="mt-auto flex flex-wrap items-center gap-x-5 gap-y-2 border-t border-line pt-3 text-sm">
          {listing.reviewCount > 0 ? (
            <p className="flex items-center gap-2">
              <span className="rounded-md bg-primary px-1.5 py-0.5 text-xs font-bold text-white">{formatRating(listing.rating)}/5</span>
              <span className="text-muted">
                {listing.reviewCount} {listing.reviewCount === 1 ? "review" : "reviews"}
              </span>
              <Star aria-hidden="true" className="size-4 fill-star text-star" />
            </p>
          ) : (
            <p className="text-muted">No reviews yet</p>
          )}
          <p className="flex min-w-0 items-center gap-1.5 text-muted">
            <span className="truncate">by {listing.provider.displayName}</span>
            {listing.provider.verified && (
              <span className="inline-flex shrink-0 items-center gap-1 font-medium text-emerald-700">
                <BadgeCheck aria-hidden="true" className="size-4" />
                Verified
              </span>
            )}
          </p>
        </div>
      </div>

      <div className="flex items-end justify-between gap-3 border-t border-line pt-3 sm:col-span-2 lg:col-span-1 lg:flex-col lg:items-end lg:justify-end lg:border-t-0 lg:border-l lg:pt-0 lg:pl-5">
        <p className="text-right">
          <span className="text-2xl font-extrabold text-ink">{formatMoney(listing.price.price)}</span>
          <span className="text-sm text-muted"> /{unitLabel(listing.price.unit)}</span>
        </p>
        <span className="relative z-10 inline-flex h-11 items-center gap-1 rounded-lg bg-primary px-5 text-sm font-semibold text-white transition-colors group-hover:bg-primary-hover lg:w-full lg:justify-center">
          View details
          <ChevronRight aria-hidden="true" className="size-4" />
        </span>
      </div>
    </article>
  );
}
