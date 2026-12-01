import { Suspense } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { SectionState, loadErrorTitle } from "@/components/marketplace/section-state";
import { Skeleton } from "@/components/ui/skeleton";
import { OWNER_ROUTES } from "@/features/auth/roles";
import { ListingForm } from "@/features/owner/listing-form";
import { draftFromListing } from "@/features/owner/listing-model";
import { ListingStatusBadge } from "@/features/owner/listing-status";
import { CARD, NotAnOwner, OwnerPage, PageHeading, requireOwner } from "@/features/owner/owner-shell";
import { getCategories } from "@/services/catalog";
import { getOwnerListing } from "@/services/owner";

export const metadata: Metadata = {
  title: "Edit listing",
  robots: { index: false, follow: false },
};

async function EditListingContent({ params }: { params: PageProps<"/owner/listings/[id]/edit">["params"] }) {
  const { id } = await params;
  const user = await requireOwner(OWNER_ROUTES.editListing(id));
  if (!user) return <NotAnOwner />;

  let data;
  try {
    const [listing, categories] = await Promise.all([getOwnerListing(id), getCategories()]);
    data = { listing, categories };
  } catch {
    return <SectionState kind="error" title={loadErrorTitle("this listing")} />;
  }
  if (!data.listing) notFound();
  const { listing, categories } = data;

  return (
    <>
      <PageHeading title="Edit listing" description={listing.title} aside={<ListingStatusBadge status={listing.status} />} />
      {listing.editable ? (
        <div className="mt-8">
          <ListingForm categories={categories} initial={draftFromListing(listing)} listingId={listing.id} />
        </div>
      ) : (
        <div className={`${CARD} mt-8`}>
          <p className="text-sm text-ink">
            This listing is {listing.status === "PUBLISHED" ? "live" : "archived"}. To change it, contact Rentivo support.
          </p>
          <Link href={OWNER_ROUTES.listings} className="mt-4 inline-flex text-sm font-semibold text-primary hover:underline">
            Back to your listings
          </Link>
        </div>
      )}
    </>
  );
}

export default function EditListingPage({ params }: PageProps<"/owner/listings/[id]/edit">) {
  return (
    <OwnerPage>
      <Suspense
        fallback={
          <div aria-busy="true">
            <Skeleton className="h-9 w-56" />
            <Skeleton className="mt-8 h-96 rounded-[var(--radius-card)]" />
          </div>
        }
      >
        <EditListingContent params={params} />
      </Suspense>
    </OwnerPage>
  );
}
