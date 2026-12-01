import { Suspense } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { CalendarClock, ChevronRight, MapPin } from "lucide-react";
import { SectionState, loadErrorTitle } from "@/components/marketplace/section-state";
import { Skeleton } from "@/components/ui/skeleton";
import { BookingStatusBadge } from "@/features/booking/booking-status";
import { formatWhen } from "@/features/booking/booking-summary";
import type { Booking } from "@/lib/api/types";
import { getCurrentUser } from "@/lib/auth/session";
import { formatMoney } from "@/lib/format";
import { getMyBookings } from "@/services/bookings";

export const metadata: Metadata = {
  title: "My bookings",
  robots: { index: false, follow: false },
};

const CONTAINER = "mx-auto w-full max-w-4xl px-4 sm:px-6 lg:px-8";
const CARD = "rounded-[var(--radius-card)] border border-line bg-surface shadow-[var(--shadow-card)]";

/** My bookings: the signed-in renter's requests and bookings, newest first. */
async function BookingsContent() {
  const user = await getCurrentUser();
  if (!user) redirect("/login?next=/bookings");

  let bookings: Booking[];
  try {
    bookings = await getMyBookings();
  } catch {
    return <SectionState kind="error" title={loadErrorTitle("your bookings")} />;
  }

  if (bookings.length === 0) {
    return (
      <div className={`${CARD} flex flex-col items-center p-8 text-center`}>
        <span className="flex size-12 items-center justify-center rounded-full bg-primary-soft text-primary">
          <CalendarClock aria-hidden="true" className="size-6" />
        </span>
        <p className="mt-4 text-sm text-ink">No bookings yet. When you book a rental, it shows up here.</p>
        <Link href="/rentals" className="mt-6 inline-flex h-11 items-center justify-center rounded-lg bg-navy px-5 text-sm font-semibold text-white hover:bg-primary">
          Browse rentals
        </Link>
      </div>
    );
  }

  return (
    <ul className="flex flex-col gap-3">
      {bookings.map((booking) => (
        <li key={booking.reference}>
          <Link href={`/bookings/${booking.reference}`} className={`${CARD} flex items-center gap-4 p-4 transition-colors hover:border-input sm:p-5`}>
            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="truncate font-bold text-navy">{booking.listing.title}</h2>
                <BookingStatusBadge status={booking.status} />
              </div>
              <p className="mt-1 text-sm text-ink">
                {formatWhen(booking.start)} → {formatWhen(booking.end)}
              </p>
              <p className="mt-1 flex flex-wrap items-center gap-x-3 text-xs text-muted">
                <span className="inline-flex items-center gap-1">
                  <MapPin aria-hidden="true" className="size-3" />
                  {booking.listing.area}, {booking.listing.city}
                </span>
                <span>{booking.reference}</span>
                <span className="font-semibold text-ink">{formatMoney(booking.price.total)}</span>
              </p>
            </div>
            <ChevronRight aria-hidden="true" className="size-5 shrink-0 text-muted" />
          </Link>
        </li>
      ))}
    </ul>
  );
}

export default function BookingsPage() {
  return (
    <div className="bg-canvas py-10 sm:py-14">
      <div className={CONTAINER}>
        <h1 className="text-3xl font-extrabold tracking-tight text-navy">My bookings</h1>
        <p className="mt-1 mb-8 text-sm text-muted">Your booking requests and rentals.</p>
        <Suspense
          fallback={
            <div aria-busy="true" className="flex flex-col gap-3">
              <Skeleton className="h-24 rounded-[var(--radius-card)]" />
              <Skeleton className="h-24 rounded-[var(--radius-card)]" />
            </div>
          }
        >
          <BookingsContent />
        </Suspense>
      </div>
    </div>
  );
}
