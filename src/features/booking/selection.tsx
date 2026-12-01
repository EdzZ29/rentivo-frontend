import "server-only";

import { connection } from "next/server";
import { Check } from "lucide-react";
import { BookingBox } from "@/features/booking/booking-box";
import { manilaIso } from "@/features/booking/booking-model";
import { bookingModeFor, type BookingMode } from "@/features/browse/booking-modes";
import type { BookingQuote, Category, ListingDetail } from "@/lib/api/types";
import { cn } from "@/lib/utils";
import { quoteBooking } from "@/services/bookings";
import { getCategories, getListing } from "@/services/catalog";

export const BOOK_CARD = "rounded-[var(--radius-card)] border border-line bg-surface p-5 shadow-[var(--shadow-card)] sm:p-6";

export type Selection =
  | { kind: "not-found" }
  | { kind: "choose-dates"; listing: ListingDetail; mode: BookingMode; start?: string; end?: string; message?: string }
  | {
      kind: "ready";
      listing: ListingDetail;
      categories: Category[];
      mode: BookingMode;
      quote: BookingQuote;
      /** Local `YYYY-MM-DDTHH:MM` values, as in the URL. */
      start: string;
      end: string;
      startIso: string;
      endIso: string;
    };

/** The listing and a live quote for the chosen period, or why the renter must pick (other) dates. */
export async function loadSelection(slug: string, start: string, end: string): Promise<Selection> {
  await connection();
  const [listing, categories] = await Promise.all([getListing(slug), getCategories()]);
  if (!listing) return { kind: "not-found" };
  const mode = bookingModeFor(categories, listing.category.slug, listing.subcategory?.slug);

  const startIso = manilaIso(start);
  const endIso = manilaIso(end);
  if (!startIso || !endIso) return { kind: "choose-dates", listing, mode };

  const result = await quoteBooking({ listing: listing.slug, start: startIso, end: endIso });
  if ("problem" in result) {
    const message = result.problem.fieldErrors[0]?.message ?? result.problem.detail ?? "Those dates can't be booked.";
    return { kind: "choose-dates", listing, mode, start, end, message };
  }
  if (!result.quote.available) {
    return { kind: "choose-dates", listing, mode, start, end, message: "It's already booked for some of those dates. Choose other dates." };
  }
  return { kind: "ready", listing, categories, mode, quote: result.quote, start, end, startIso, endIso };
}

/** `?start=…&end=…` for the booking pages. */
export const periodQuery = (start: string, end: string) => new URLSearchParams({ start, end }).toString();

export function BookingSteps({ current }: { current: 1 | 2 | 3 }) {
  const steps = ["Your selection", "Your details", "Payment"];
  return (
    <ol aria-label="Booking steps" className="flex flex-wrap items-center gap-x-3 gap-y-2 text-sm font-semibold">
      {steps.map((label, index) => {
        const step = index + 1;
        const done = step < current;
        return (
          <li key={label} aria-current={step === current ? "step" : undefined} className="flex items-center gap-2">
            <span className={cn("flex size-6 items-center justify-center rounded-full text-xs text-white", step <= current ? "bg-primary" : "bg-navy")}>
              {done ? <Check aria-hidden="true" className="size-3.5" /> : step}
            </span>
            <span className={step > current ? "text-muted" : "text-ink"}>{label}</span>
            {step < steps.length && (
              <span aria-hidden="true" className="text-primary">
                ›
              </span>
            )}
          </li>
        );
      })}
    </ol>
  );
}

/** Pick (other) dates: shown when dates are missing, refused, or already booked. */
export function ChooseDates({ listing, mode, start, end, message }: Extract<Selection, { kind: "choose-dates" }>) {
  return (
    <div className="mx-auto max-w-md">
      <div className={BOOK_CARD}>
        <h1 className="text-xl font-bold text-navy">Choose your dates</h1>
        <p className="mt-1 text-sm text-muted">{listing.title}</p>
        <div className="mt-5">
          <BookingBox
            action={`/rentals/${listing.slug}/book`}
            startLabel={mode.startLabel}
            endLabel={mode.endLabel}
            withTime={mode.withTime}
            defaultStartTime={mode.defaultStartTime}
            defaultEndTime={mode.defaultEndTime}
            defaultSpanDays={mode.defaultSpanDays}
            today={new Date().toLocaleDateString("en-CA", { timeZone: "Asia/Manila" })}
            initialStart={start}
            initialEnd={end}
            error={message}
            submitLabel="Check price"
          />
        </div>
      </div>
    </div>
  );
}
