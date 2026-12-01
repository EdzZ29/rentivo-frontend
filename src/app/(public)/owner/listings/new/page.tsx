import { Suspense } from "react";
import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { SectionState, loadErrorTitle } from "@/components/marketplace/section-state";
import { Skeleton } from "@/components/ui/skeleton";
import { OWNER_ROUTES } from "@/features/auth/roles";
import { ListingForm } from "@/features/owner/listing-form";
import { emptyDraft } from "@/features/owner/listing-model";
import { NotAnOwner, OwnerPage, PageHeading, requireOwner } from "@/features/owner/owner-shell";
import { getMyPartnerSubscription, getOwnerProfile } from "@/services/owner";
import { getCategories } from "@/services/catalog";

export const metadata: Metadata = {
  title: "Add a listing",
  robots: { index: false, follow: false },
};

async function NewListingContent() {
  const user = await requireOwner(OWNER_ROUTES.newListing);
  if (!user) return <NotAnOwner />;

  let categories;
  let ready = false;
  try {
    const [profile, subscription, all] = await Promise.all([getOwnerProfile(), getMyPartnerSubscription(), getCategories()]);
    ready = profile !== null && subscription !== null && subscription.status !== "CANCELLED";
    categories = all;
  } catch {
    return <SectionState kind="error" title={loadErrorTitle("the listing form")} />;
  }
  // Listings come after the partner setup.
  if (!ready) redirect(OWNER_ROUTES.setup);

  return (
    <>
      <PageHeading title="Add a listing" description="Tell renters what you're renting out, how much it costs, and your rental rules." />
      <div className="mt-8">
        <ListingForm categories={categories} initial={emptyDraft()} listingId={null} />
      </div>
    </>
  );
}

export default function NewListingPage() {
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
        <NewListingContent />
      </Suspense>
    </OwnerPage>
  );
}
