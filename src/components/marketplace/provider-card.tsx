import Image from "next/image";
import Link from "next/link";
import { BadgeCheck, Star } from "lucide-react";
import { Skeleton } from "@/components/ui/skeleton";
import type { ProviderProfile } from "@/lib/api/types";
import { formatCount, formatRating, initials } from "@/lib/format";

const TYPE_LABELS: Record<ProviderProfile["type"], string> = {
  INDIVIDUAL: "Individual",
  BUSINESS: "Business",
};

/** Verified provider summary (FR-015). The whole card links to the provider's public profile. */
export function ProviderCard({ provider }: { provider: ProviderProfile }) {
  const hasReviews = provider.reviewCount > 0;
  return (
    <article className="relative flex h-full items-center gap-3.5 rounded-[var(--radius-card)] border border-line bg-surface p-4 transition-[transform,box-shadow] duration-300 ease-[var(--ease-out-soft)] hover:-translate-y-1 hover:shadow-[var(--shadow-pop)] has-[a:focus-visible]:outline-2 has-[a:focus-visible]:outline-offset-2 has-[a:focus-visible]:outline-primary">
      <div className="relative flex size-14 shrink-0 items-center justify-center overflow-hidden rounded-2xl bg-navy text-base font-bold text-white">
        {provider.avatarUrl ? (
          <Image src={provider.avatarUrl} alt="" fill sizes="48px" unoptimized className="object-cover" />
        ) : (
          <span aria-hidden="true">{initials(provider.displayName)}</span>
        )}
      </div>
      <div className="min-w-0 flex-1">
        <h3 className="flex min-w-0 items-center gap-1 font-bold text-ink" title={provider.displayName}>
          <Link
            href={`/providers/${provider.slug}`}
            className="truncate after:absolute after:inset-0 after:rounded-[var(--radius-card)] focus-visible:outline-none"
          >
            {provider.displayName}
          </Link>
          {provider.verified && (
            <>
              <BadgeCheck aria-hidden="true" className="size-4 shrink-0 text-primary" />
              <span className="sr-only">Verified</span>
            </>
          )}
        </h3>
        <p className="truncate text-sm text-muted">
          {TYPE_LABELS[provider.type]} · {formatCount(provider.listingCount)}{" "}
          {provider.listingCount === 1 ? "rental" : "rentals"}
        </p>
        <p className="mt-0.5 flex items-center gap-1 text-sm text-muted">
          <Star aria-hidden="true" className="size-3.5 fill-star text-star" />
          {hasReviews ? (
            <>
              <span aria-hidden="true">
                <span className="font-medium text-ink">{formatRating(provider.ratingAverage)}</span> ({provider.reviewCount})
              </span>
              <span className="sr-only">
                Rated {formatRating(provider.ratingAverage)} out of 5 from {provider.reviewCount} reviews
              </span>
            </>
          ) : (
            <span className="font-medium text-ink">New</span>
          )}
        </p>
      </div>
    </article>
  );
}

export function ProviderCardSkeleton() {
  return (
    <div className="flex h-full items-center gap-3.5 rounded-[var(--radius-card)] border border-line bg-surface p-4">
      <Skeleton className="size-14 shrink-0 rounded-2xl" />
      <div className="flex-1">
        <Skeleton className="h-6 w-2/3" />
        <Skeleton className="mt-0.5 h-5 w-1/2" />
        <Skeleton className="mt-0.5 h-5 w-16" />
      </div>
    </div>
  );
}
