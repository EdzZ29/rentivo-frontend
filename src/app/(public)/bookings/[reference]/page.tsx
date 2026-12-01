import { Suspense } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { connection } from "next/server";
import { ArrowLeft, CircleCheck } from "lucide-react";
import { SectionState, loadErrorTitle } from "@/components/marketplace/section-state";
import { Skeleton } from "@/components/ui/skeleton";
import { BookingStatusBadge, bookingStatusText } from "@/features/booking/booking-status";
import { PriceDetails, RentalCard } from "@/features/booking/booking-summary";
import { sectionsOf } from "@/features/booking/booking-model";
import { bookingModeFor } from "@/features/browse/booking-modes";
import type { Booking } from "@/lib/api/types";
import { getCurrentUser } from "@/lib/auth/session";
import { getMyBooking } from "@/services/bookings";
import { getCategories } from "@/services/catalog";

export const metadata: Metadata = {
  title: "Your booking",
  robots: { index: false, follow: false },
};

const CONTAINER = "mx-auto w-full max-w-6xl px-4 sm:px-6 lg:px-8";
const CARD = "rounded-[var(--radius-card)] border border-line bg-surface p-5 shadow-[var(--shadow-card)] sm:p-6";

function DetailList({ rows }: { rows: { label: string; value: string }[] }) {
  return (
    <dl className="mt-3 grid gap-3 sm:grid-cols-2">
      {rows.map((row) => (
        <div key={row.label}>
          <dt className="text-xs text-muted">{row.label}</dt>
          <dd className="text-sm font-semibold break-words text-ink">{row.value}</dd>
        </div>
      ))}
    </dl>
  );
}

async function BookingContent({ params, searchParams }: PageProps<"/bookings/[reference]">) {
  await connection();
  const { reference } = await params;
  const user = await getCurrentUser();
  if (!user) redirect(`/login?next=${encodeURIComponent(`/bookings/${reference}`)}`);

  let booking: Booking | null;
  let categories;
  try {
    [booking, categories] = await Promise.all([getMyBooking(reference), getCategories()]);
  } catch {
    return <SectionState kind="error" title={loadErrorTitle("your booking")} />;
  }
  if (!booking) notFound();
  const { new: isNew } = await searchParams;
  const mode = bookingModeFor(categories, booking.listing.categorySlug);
  const sections = sectionsOf(booking.details);

  return (
    <>
      <Link href="/bookings" className="mb-6 inline-flex items-center gap-1.5 text-sm font-semibold text-muted hover:text-ink">
        <ArrowLeft aria-hidden="true" className="size-4" /> My bookings
      </Link>

      {isNew === "1" && (
        <div role="status" className="mb-6 flex items-start gap-3 rounded-[var(--radius-card)] border border-success/25 bg-success-soft p-4 text-sm text-ink">
          <CircleCheck aria-hidden="true" className="mt-0.5 size-5 shrink-0 text-success" />
          <p>
            <strong className="font-semibold">Request sent!</strong> {booking.providerName} will confirm your booking. We emailed the
            details to <strong className="font-semibold">{booking.contact.email}</strong>.
          </p>
        </div>
      )}

      <div className="flex flex-wrap items-center gap-3">
        <h1 className="text-3xl font-extrabold tracking-tight text-navy">Booking {booking.reference}</h1>
        <BookingStatusBadge status={booking.status} />
      </div>
      <p className="mt-1 text-sm text-muted">{bookingStatusText(booking.status)}</p>

      <div className="mt-8 grid gap-6 lg:grid-cols-[minmax(0,1fr)_360px]">
        <div className="flex min-w-0 flex-col gap-4">
          {sections.map((section) => (
            <section key={section.title} aria-label={section.title} className={CARD}>
              <h2 className="text-lg font-bold text-navy">{section.title}</h2>
              <DetailList rows={section.fields.map((line) => ({ label: line.label, value: line.displayValue }))} />
            </section>
          ))}
          <section aria-label="Contact info" className={CARD}>
            <h2 className="text-lg font-bold text-navy">Contact info</h2>
            <DetailList
              rows={[
                { label: "Full name", value: booking.contact.fullName },
                { label: "Mobile number", value: booking.contact.phone },
                { label: "Email", value: booking.contact.email },
              ]}
            />
          </section>
          {booking.specialRequests && (
            <section aria-label="Special requests" className={CARD}>
              <h2 className="text-lg font-bold text-navy">Special requests</h2>
              <p className="mt-2 text-sm whitespace-pre-line text-ink">{booking.specialRequests}</p>
            </section>
          )}
          <section aria-label="Payment" className={CARD}>
            <h2 className="text-lg font-bold text-navy">Payment</h2>
            <p className="mt-2 text-sm text-ink">Pay the owner at pick-up. Nothing has been charged.</p>
          </section>
        </div>
        <aside aria-label="Booking summary" className="flex flex-col gap-4">
          <RentalCard
            listing={{
              title: booking.listing.title,
              imageUrl: booking.listing.imageUrl,
              imageAlt: booking.listing.title,
              categoryName: booking.listing.categoryName,
              area: booking.listing.area,
              city: booking.listing.city,
              providerName: booking.providerName,
              href: booking.listing.slug ? `/rentals/${booking.listing.slug}` : null,
            }}
            start={booking.start}
            end={booking.end}
            startLabel={mode.startLabel}
            endLabel={mode.endLabel}
            withTime={mode.withTime}
          />
          <PriceDetails price={booking.price} />
        </aside>
      </div>
    </>
  );
}

/** One of the renter's bookings: status, details, contact, price. */
export default function BookingPage(props: PageProps<"/bookings/[reference]">) {
  return (
    <div className="bg-canvas py-10 sm:py-14">
      <div className={CONTAINER}>
        <Suspense
          fallback={
            <div aria-busy="true">
              <Skeleton className="h-9 w-72" />
              <Skeleton className="mt-8 h-96 rounded-[var(--radius-card)]" />
            </div>
          }
        >
          <BookingContent {...props} />
        </Suspense>
      </div>
    </div>
  );
}
