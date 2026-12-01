import { Suspense } from "react";
import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { SectionState, loadErrorTitle } from "@/components/marketplace/section-state";
import { Skeleton } from "@/components/ui/skeleton";
import { AUTH_ROUTES } from "@/features/auth/roles";
import { PriceDetails, RentalCard } from "@/features/booking/booking-summary";
import { CheckoutForm } from "@/features/booking/checkout-form";
import { BookingSteps, ChooseDates, loadSelection, periodQuery, type Selection } from "@/features/booking/selection";
import { getCurrentUser } from "@/lib/auth/session";

export const metadata: Metadata = {
  title: "Your details",
  robots: { index: false, follow: false },
};

const CONTAINER = "mx-auto w-full max-w-6xl px-4 sm:px-6 lg:px-8";

async function DetailsContent({ params, searchParams }: PageProps<"/rentals/[slug]/book/details">) {
  const { slug } = await params;
  const query = await searchParams;
  const start = typeof query.start === "string" ? query.start : "";
  const end = typeof query.end === "string" ? query.end : "";
  const here = `/rentals/${slug}/book/details?${periodQuery(start, end)}`;

  const user = await getCurrentUser();
  if (!user) redirect(`${AUTH_ROUTES.renter.login}?next=${encodeURIComponent(here)}`);

  let selection: Selection;
  try {
    selection = await loadSelection(slug, start, end);
  } catch {
    return <SectionState kind="error" title={loadErrorTitle("this booking")} />;
  }
  if (selection.kind === "not-found") notFound();
  if (selection.kind === "choose-dates") return <ChooseDates {...selection} />;

  const { listing, categories, mode, quote } = selection;
  const fields = categories.find((category) => category.slug === listing.category.slug)?.bookingFields ?? [];
  const selectionHref = `/rentals/${listing.slug}/book?${periodQuery(start, end)}`;
  return (
    <>
      <BookingSteps current={2} />
      <div className="mt-6 grid gap-6 lg:grid-cols-[minmax(0,1fr)_360px]">
        <div className="min-w-0">
          <CheckoutForm
            listingSlug={listing.slug}
            start={selection.startIso}
            end={selection.endIso}
            fields={fields}
            defaults={{ fullName: user.fullName, email: user.email }}
            policies={listing.policies}
            returnTo={here}
            changeDatesHref={`/rentals/${listing.slug}/book`}
          />
        </div>
        <aside aria-label="Booking summary" className="flex flex-col gap-4 lg:sticky lg:top-24 lg:self-start">
          <RentalCard
            listing={{
              title: listing.title,
              imageUrl: listing.images[0]?.url ?? null,
              imageAlt: listing.images[0]?.alt ?? listing.title,
              categoryName: listing.subcategory?.name ?? listing.category.name,
              area: listing.area,
              city: listing.city,
              providerName: listing.provider.displayName,
              href: `/rentals/${listing.slug}`,
            }}
            start={quote.start}
            end={quote.end}
            startLabel={mode.startLabel}
            endLabel={mode.endLabel}
            withTime={mode.withTime}
            changeHref={selectionHref}
          />
          <PriceDetails price={quote.price} />
        </aside>
      </div>
    </>
  );
}

/** Step 2: the renter's details for this category, contact, special requests and payment. */
export default function BookingDetailsPage(props: PageProps<"/rentals/[slug]/book/details">) {
  return (
    <div className="bg-canvas py-8 sm:py-10">
      <div className={CONTAINER}>
        <Suspense
          fallback={
            <div aria-busy="true" className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_360px]">
              <Skeleton className="h-[36rem] rounded-[var(--radius-card)]" />
              <Skeleton className="h-96 rounded-[var(--radius-card)]" />
            </div>
          }
        >
          <DetailsContent {...props} />
        </Suspense>
      </div>
    </div>
  );
}
