import { Suspense } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import {
  Banknote,
  BadgeCheck,
  BriefcaseBusiness,
  CalendarDays,
  ChevronLeft,
  CircleCheck,
  Clock,
  CreditCard,
  FileText,
  IdCard,
  MapPin,
  Sailboat,
  ScrollText,
  Star,
  Ticket,
} from "lucide-react";
import { CardImage } from "@/components/marketplace/card-image";
import { SectionState, loadErrorTitle } from "@/components/marketplace/section-state";
import { Skeleton } from "@/components/ui/skeleton";
import { formatWhen, unitCountLabel } from "@/features/booking/booking-summary";
import { requirementsFor, type Requirement } from "@/features/booking/requirements";
import { BOOK_CARD, BookingSteps, ChooseDates, loadSelection, periodQuery, type Selection } from "@/features/booking/selection";
import { formatMoney, formatRating } from "@/lib/format";

export const metadata: Metadata = {
  title: "Your selection",
  robots: { index: false, follow: false },
};

const CONTAINER = "mx-auto w-full max-w-6xl px-4 sm:px-6 lg:px-8";
const ICONS: Record<Requirement["icon"], typeof IdCard> = {
  id: IdCard,
  license: CreditCard,
  business: BriefcaseBusiness,
  voucher: Ticket,
  deposit: Banknote,
  boat: Sailboat,
};

const hoursLabel = (hours: number) => (hours % 24 === 0 ? `${hours / 24} day${hours === 24 ? "" : "s"}` : `${hours} hour${hours === 1 ? "" : "s"}`);

async function SelectionContent({ params, searchParams }: PageProps<"/rentals/[slug]/book">) {
  const { slug } = await params;
  const query = await searchParams;
  const start = typeof query.start === "string" ? query.start : "";
  const end = typeof query.end === "string" ? query.end : "";

  let selection: Selection;
  try {
    selection = await loadSelection(slug, start, end);
  } catch {
    return <SectionState kind="error" title={loadErrorTitle("your selection")} />;
  }
  if (selection.kind === "not-found") notFound();
  if (selection.kind === "choose-dates") return <ChooseDates {...selection} />;

  const { listing, mode, quote } = selection;
  const { price } = quote;
  const image = listing.images[0];
  const requirements = requirementsFor(mode.id, listing.deposit ? formatMoney(listing.deposit) : null);
  const continueHref = `/rentals/${listing.slug}/book/details?${periodQuery(start, end)}`;
  const highlights = [
    { icon: BadgeCheck, text: "The owner confirms your request" },
    { icon: Banknote, text: "Pay the owner at pick-up — nothing charged now" },
    ...(listing.minDurationHours ? [{ icon: Clock, text: `Shortest rental ${hoursLabel(listing.minDurationHours)}` }] : []),
    ...(listing.unitsAvailable > 1 ? [{ icon: CircleCheck, text: `${listing.unitsAvailable} available` }] : []),
  ];

  return (
    <>
      <Link href={`/rentals/${listing.slug}`} className="mb-4 inline-flex items-center gap-1 text-sm font-semibold text-primary hover:underline">
        <ChevronLeft aria-hidden="true" className="size-4" /> Back to the rental
      </Link>
      <BookingSteps current={1} />

      <div className="mt-6 grid gap-6 lg:grid-cols-[minmax(0,1fr)_320px]">
        <div className="flex min-w-0 flex-col gap-4">
          {/* The rental */}
          <section aria-labelledby="rental-title" className={`${BOOK_CARD} grid gap-5 sm:grid-cols-[200px_minmax(0,1fr)]`}>
            <div>
              {image && (
                <div className="relative aspect-[4/3] overflow-hidden rounded-xl bg-subtle">
                  <CardImage src={image.url} alt={image.alt ?? listing.title} sizes="200px" preload />
                </div>
              )}
              <p className="mt-3 text-sm font-semibold text-ink">{listing.provider.displayName}</p>
              <p className="mt-1 flex items-center gap-1.5 text-sm">
                {listing.reviewCount > 0 ? (
                  <>
                    <span className="rounded-md bg-primary px-1.5 py-0.5 text-xs font-bold text-white">{formatRating(listing.rating)}/5</span>
                    <span className="text-muted">{listing.reviewCount} reviews</span>
                  </>
                ) : (
                  <span className="inline-flex items-center gap-1 text-muted">
                    <Star aria-hidden="true" className="size-3.5" /> New on Rentivo
                  </span>
                )}
              </p>
            </div>
            <div className="min-w-0">
              <h1 id="rental-title" className="text-2xl font-extrabold tracking-tight text-navy">
                {listing.title}
              </h1>
              <p className="mt-0.5 text-sm text-muted">{listing.subcategory?.name ?? listing.category.name}</p>
              {listing.attributes.length > 0 && (
                <ul className="mt-3 flex flex-wrap gap-x-4 gap-y-1.5 text-sm text-ink">
                  {listing.attributes.slice(0, 6).map((attribute) => (
                    <li key={attribute.key} className="inline-flex items-center gap-1.5">
                      <CircleCheck aria-hidden="true" className="size-3.5 text-muted" />
                      <span className="text-muted">{attribute.label}:</span> {attribute.displayValue}
                    </li>
                  ))}
                </ul>
              )}
              <ul className="mt-4 grid gap-2 border-t border-line pt-4 text-sm sm:grid-cols-2">
                {highlights.map((item) => (
                  <li key={item.text} className="flex items-center gap-2 text-ink">
                    <item.icon aria-hidden="true" className="size-4 shrink-0 text-success" />
                    {item.text}
                  </li>
                ))}
              </ul>
            </div>
          </section>

          {/* Period and place */}
          <section aria-labelledby="period-title" className={BOOK_CARD}>
            <h2 id="period-title" className="text-xl font-bold text-navy">
              {mode.startLabel} &amp; {mode.endLabel.toLowerCase()}
            </h2>
            <p className="mt-4 flex flex-wrap items-center gap-2 text-sm font-semibold text-ink">
              <CalendarDays aria-hidden="true" className="size-4 text-muted" />
              {formatWhen(quote.start, mode.withTime)} – {formatWhen(quote.end, mode.withTime)}
              <span className="font-normal text-muted">|</span>
              {unitCountLabel(price)}
              <Link href={`/rentals/${listing.slug}#book`} className="ml-1 font-semibold text-primary hover:underline">
                Change
              </Link>
            </p>
            <div className="mt-4 flex items-start gap-2 text-sm">
              <MapPin aria-hidden="true" className="mt-0.5 size-4 shrink-0 text-muted" />
              <div>
                <p className="font-semibold text-ink">
                  {listing.area}, {listing.city}
                </p>
                <p className="mt-0.5 text-muted">The owner shares the exact {mode.id === "stay" || mode.id === "lease" ? "address" : "pick-up point"} once they confirm.</p>
              </div>
            </div>
            <p className="mt-4 text-xs text-muted">
              Note: all times are Philippine time. Please arrive on time — the owner may not be able to hand over the rental if you are late.
            </p>
          </section>

          {/* What to bring */}
          <section aria-labelledby="documents-title" className={BOOK_CARD}>
            <h2 id="documents-title" className="text-xl font-bold text-navy">
              Required documents at {mode.id === "stay" ? "check-in" : "pick-up"}
            </h2>
            <ul className="mt-2 divide-y divide-line">
              {requirements.map((item) => {
                const Icon = ICONS[item.icon];
                return (
                  <li key={item.title} className="py-4">
                    <h3 className="flex items-center gap-2 text-base font-semibold text-ink">
                      <Icon aria-hidden="true" className="size-4 text-muted" /> {item.title}
                    </h3>
                    {item.lines.map((line) => (
                      <p key={line} className="mt-1 pl-6 text-sm text-ink">
                        {line}
                      </p>
                    ))}
                  </li>
                );
              })}
            </ul>
          </section>

          {/* Policies */}
          <section aria-labelledby="policies-title" className={BOOK_CARD}>
            <h2 id="policies-title" className="text-xl font-bold text-navy">
              Policies &amp; notes
            </h2>
            <div className="mt-2 divide-y divide-line">
              {listing.policies.length > 0 && (
                <div className="py-4">
                  <h3 className="flex items-center gap-2 text-sm font-semibold text-ink">
                    <ScrollText aria-hidden="true" className="size-4 text-muted" /> The owner&apos;s rental rules
                  </h3>
                  <ul className="mt-2 flex list-disc flex-col gap-1 pl-10 text-sm text-ink">
                    {listing.policies.map((rule) => (
                      <li key={rule}>{rule}</li>
                    ))}
                  </ul>
                </div>
              )}
              {(listing.minDurationHours || listing.maxDurationHours) && (
                <div className="py-4">
                  <h3 className="flex items-center gap-2 text-sm font-semibold text-ink">
                    <Clock aria-hidden="true" className="size-4 text-muted" /> Rental length
                  </h3>
                  <p className="mt-1 pl-6 text-sm text-ink">
                    {listing.minDurationHours ? `At least ${hoursLabel(listing.minDurationHours)}` : "No minimum"}
                    {listing.maxDurationHours ? `, at most ${hoursLabel(listing.maxDurationHours)}.` : "."}
                  </p>
                </div>
              )}
              <div className="py-4">
                <h3 className="flex items-center gap-2 text-sm font-semibold text-ink">
                  <FileText aria-hidden="true" className="size-4 text-muted" /> Payment
                </h3>
                <p className="mt-1 pl-6 text-sm text-ink">
                  Nothing is charged online. Pay the owner the total{listing.deposit ? " and the deposit" : ""} when you get the rental.
                </p>
              </div>
            </div>
          </section>
        </div>

        {/* Price details */}
        <aside aria-label="Price details" className="flex flex-col gap-3 lg:sticky lg:top-24 lg:self-start">
          <section className={BOOK_CARD}>
            <h2 className="text-xl font-bold text-navy">Price details</h2>
            <p className="mt-3 flex items-baseline justify-between gap-3">
              <span className="font-semibold text-ink">Pay at pick-up</span>
              <span className="text-lg font-extrabold text-navy">{formatMoney(price.total)}</span>
            </p>
          </section>
          <details open className={`${BOOK_CARD} group`}>
            <summary className="flex cursor-pointer list-none items-start justify-between gap-3">
              <span>
                <span className="font-semibold text-ink">Rental fee</span>
                <span className="block text-xs text-muted">
                  {formatMoney(price.unitPrice)} × {unitCountLabel(price)}
                </span>
              </span>
              <span className="font-semibold text-ink">{formatMoney(price.rental)}</span>
            </summary>
            {price.fees.length > 0 && (
              <ul className="mt-3 flex flex-col gap-2 border-t border-line pt-3 text-sm">
                {price.fees.map((fee) => (
                  <li key={fee.name} className="flex justify-between gap-3">
                    <span className="text-ink">
                      {fee.name}
                      <span className="block text-xs text-muted">{fee.chargeType === "PER_UNIT" ? `Per ${price.unit}` : "Once"}</span>
                    </span>
                    <span className="font-semibold text-ink">{formatMoney(fee.amount)}</span>
                  </li>
                ))}
              </ul>
            )}
          </details>
          {price.deposit && (
            <section className={`${BOOK_CARD} text-sm`}>
              <p className="flex justify-between gap-3">
                <span className="font-semibold text-ink">Refundable deposit</span>
                <span className="font-semibold text-ink">{formatMoney(price.deposit)}</span>
              </p>
              <p className="mt-1 text-xs text-muted">Paid to the owner at pick-up, not part of the total.</p>
            </section>
          )}
          <div className={BOOK_CARD}>
            <Link
              href={continueHref}
              className="inline-flex h-12 w-full items-center justify-center rounded-lg bg-primary text-base font-bold text-white transition-colors hover:bg-primary-hover focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
            >
              Continue
            </Link>
          </div>
        </aside>
      </div>
    </>
  );
}

/** Step 1 of booking: review the rental, period, what to bring, policies and price, then continue. */
export default function BookingSelectionPage(props: PageProps<"/rentals/[slug]/book">) {
  return (
    <div className="bg-canvas py-8 sm:py-10">
      <div className={CONTAINER}>
        <Suspense
          fallback={
            <div aria-busy="true" className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_320px]">
              <Skeleton className="h-[36rem] rounded-[var(--radius-card)]" />
              <Skeleton className="h-72 rounded-[var(--radius-card)]" />
            </div>
          }
        >
          <SelectionContent {...props} />
        </Suspense>
      </div>
    </div>
  );
}
