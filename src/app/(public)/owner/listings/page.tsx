import { Suspense } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { ExternalLink, MapPin, Pencil, Plus } from "lucide-react";
import { SectionState, loadErrorTitle } from "@/components/marketplace/section-state";
import { Skeleton } from "@/components/ui/skeleton";
import { OWNER_ROUTES } from "@/features/auth/roles";
import { DeleteListingButton } from "@/features/owner/delete-listing-button";
import { ListingStatusBadge, headlinePrice, statusText } from "@/features/owner/listing-status";
import { CARD, NotAnOwner, Notice, OwnerPage, PageHeading, PRIMARY_BUTTON, requireOwner } from "@/features/owner/owner-shell";
import { getMyPartnerSubscription, getOwnerListings, getOwnerProfile } from "@/services/owner";

export const metadata: Metadata = {
  title: "Your listings",
  robots: { index: false, follow: false },
};

const SAVED: Record<string, { tone: "success" | "error"; text: string }> = {
  submitted: { tone: "success", text: "Listing sent for review. Rentivo will check it before it goes public." },
  draft: { tone: "success", text: "Draft saved. Submit it for review when it's ready." },
  deleted: { tone: "success", text: "Listing deleted." },
  "delete-failed": { tone: "error", text: "That listing couldn't be deleted. Published listings are changed through Rentivo support." },
};

async function ListingsContent({ searchParams }: { searchParams: PageProps<"/owner/listings">["searchParams"] }) {
  const user = await requireOwner(OWNER_ROUTES.listings);
  if (!user) return <NotAnOwner />;

  let data;
  try {
    const [listings, profile, subscription] = await Promise.all([getOwnerListings(), getOwnerProfile(), getMyPartnerSubscription()]);
    data = { listings, ready: profile !== null && subscription !== null && subscription.status !== "CANCELLED" };
  } catch {
    return <SectionState kind="error" title={loadErrorTitle("your listings")} />;
  }

  const { saved } = await searchParams;
  const notice = typeof saved === "string" ? SAVED[saved] : undefined;
  return (
    <>
      <PageHeading
        title="Your listings"
        description="Add your items with their pricing and rental rules. Rentivo reviews each listing before it goes public."
        aside={
          data.ready ? (
            <Link href={OWNER_ROUTES.newListing} className={PRIMARY_BUTTON}>
              <Plus aria-hidden="true" className="size-4" /> Add a listing
            </Link>
          ) : null
        }
      />
      {notice && <Notice tone={notice.tone}>{notice.text}</Notice>}

      {!data.ready ? (
        <div className={`${CARD} mt-8`}>
          <h2 className="text-lg font-bold text-navy">Complete the partner setup first</h2>
          <p className="mt-1 text-sm text-muted">Set up your owner profile and choose your partner plan, then you can list your items.</p>
          <Link href={OWNER_ROUTES.setup} className={`${PRIMARY_BUTTON} mt-5`}>
            Start partner setup
          </Link>
        </div>
      ) : data.listings.length === 0 ? (
        <div className={`${CARD} mt-8 text-center`}>
          <h2 className="text-lg font-bold text-navy">No listings yet</h2>
          <p className="mt-1 text-sm text-muted">Add your first item: what it is, where it is, its pricing and your rental rules.</p>
          <Link href={OWNER_ROUTES.newListing} className={`${PRIMARY_BUTTON} mt-5`}>
            <Plus aria-hidden="true" className="size-4" /> Add your first listing
          </Link>
        </div>
      ) : (
        <ul className="mt-8 flex flex-col gap-4">
          {data.listings.map((listing) => (
            <li key={listing.id} className={`${CARD} flex flex-col gap-4 sm:flex-row sm:items-center`}>
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2">
                  <h2 className="truncate text-base font-bold text-navy">{listing.title}</h2>
                  <ListingStatusBadge status={listing.status} />
                </div>
                <p className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-muted">
                  <span>
                    {listing.category.name}
                    {listing.subcategory ? ` · ${listing.subcategory.name}` : ""}
                  </span>
                  <span className="inline-flex items-center gap-1">
                    <MapPin aria-hidden="true" className="size-3.5" />
                    {listing.area}, {listing.city}
                  </span>
                  {headlinePrice(listing) && <span className="font-semibold text-ink">{headlinePrice(listing)}</span>}
                </p>
                <p className="mt-1 text-xs text-muted">{statusText(listing.status)}</p>
              </div>
              <div className="flex shrink-0 items-center gap-1">
                {listing.status === "PUBLISHED" && (
                  <Link
                    href={`/listings/${listing.slug}`}
                    className="inline-flex h-9 items-center gap-1.5 rounded-lg px-3 text-sm font-semibold text-primary hover:bg-primary-soft"
                  >
                    <ExternalLink aria-hidden="true" className="size-4" /> View
                  </Link>
                )}
                {listing.editable && (
                  <>
                    <Link
                      href={OWNER_ROUTES.editListing(listing.id)}
                      className="inline-flex h-9 items-center gap-1.5 rounded-lg px-3 text-sm font-semibold text-ink hover:bg-subtle"
                    >
                      <Pencil aria-hidden="true" className="size-4" /> Edit
                    </Link>
                    <DeleteListingButton id={listing.id} title={listing.title} />
                  </>
                )}
              </div>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}

/** The owner's listings (owner dashboard module 2). */
export default function OwnerListingsPage({ searchParams }: PageProps<"/owner/listings">) {
  return (
    <OwnerPage>
      <Suspense
        fallback={
          <div aria-busy="true">
            <Skeleton className="h-9 w-56" />
            <Skeleton className="mt-8 h-28 rounded-[var(--radius-card)]" />
            <Skeleton className="mt-4 h-28 rounded-[var(--radius-card)]" />
          </div>
        }
      >
        <ListingsContent searchParams={searchParams} />
      </Suspense>
    </OwnerPage>
  );
}
