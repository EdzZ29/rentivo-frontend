import Link from "next/link";
import { CircleCheck, Info, MapPin } from "lucide-react";
import { CardImage } from "@/components/marketplace/card-image";
import type { BookingPrice } from "@/lib/api/types";
import { formatMoney } from "@/lib/format";

const CARD = "rounded-[var(--radius-card)] border border-line bg-surface p-5 shadow-[var(--shadow-card)]";

const UNIT_WORD: Record<BookingPrice["unit"], string> = { hour: "hour", day: "day", week: "week", month: "month" };
export const unitCountLabel = (price: BookingPrice) => `${price.unitCount} ${UNIT_WORD[price.unit]}${price.unitCount === 1 ? "" : "s"}`;

/** "Thu, Dec 3 · 10:00 AM" in Philippine time. */
export function formatWhen(iso: string, withTime = true): string {
  const date = new Date(iso);
  const day = date.toLocaleDateString("en-US", { timeZone: "Asia/Manila", weekday: "short", month: "short", day: "numeric" });
  if (!withTime) return day;
  const time = date.toLocaleTimeString("en-US", { timeZone: "Asia/Manila", hour: "numeric", minute: "2-digit" });
  return `${day} · ${time}`;
}

export interface SummaryListing {
  title: string;
  imageUrl: string | null;
  imageAlt: string;
  categoryName: string;
  area: string;
  city: string;
  providerName: string;
  href: string | null;
}

/** The rental, its period, and where it is (checkout and booking pages). */
export function RentalCard({
  listing,
  start,
  end,
  startLabel,
  endLabel,
  withTime,
  changeHref,
}: {
  listing: SummaryListing;
  start: string;
  end: string;
  startLabel: string;
  endLabel: string;
  withTime: boolean;
  changeHref?: string;
}) {
  return (
    <section aria-label="Your rental" className={CARD}>
      {listing.imageUrl && (
        <div className="relative mb-4 aspect-[16/9] overflow-hidden rounded-xl bg-subtle">
          <CardImage src={listing.imageUrl} alt={listing.imageAlt} sizes="(min-width: 1024px) 360px, 100vw" />
        </div>
      )}
      <p className="text-xs font-semibold tracking-wide text-muted uppercase">{listing.categoryName}</p>
      <h2 className="mt-0.5 text-base font-bold text-navy">
        {listing.href ? (
          <Link href={listing.href} className="hover:underline">
            {listing.title}
          </Link>
        ) : (
          listing.title
        )}
      </h2>
      <p className="mt-1 flex items-center gap-1 text-sm text-muted">
        <MapPin aria-hidden="true" className="size-3.5 shrink-0" /> {listing.area}, {listing.city} · {listing.providerName}
      </p>
      <dl className="mt-4 grid grid-cols-2 gap-3 rounded-xl bg-subtle/70 p-3 text-sm">
        <div>
          <dt className="text-xs text-muted">{startLabel}</dt>
          <dd className="font-semibold text-ink">{formatWhen(start, withTime)}</dd>
        </div>
        <div>
          <dt className="text-xs text-muted">{endLabel}</dt>
          <dd className="font-semibold text-ink">{formatWhen(end, withTime)}</dd>
        </div>
      </dl>
      {changeHref && (
        <Link href={changeHref} className="mt-3 inline-flex text-sm font-semibold text-primary hover:underline">
          Change dates
        </Link>
      )}
      <p className="mt-3 flex items-center gap-1.5 text-sm text-success">
        <CircleCheck aria-hidden="true" className="size-4" /> The owner confirms your request
      </p>
    </section>
  );
}

/** Price details: rental, fees, total to pay, and the separate deposit. */
export function PriceDetails({ price, paidLabel = "Pay at pick-up" }: { price: BookingPrice; paidLabel?: string }) {
  return (
    <section aria-labelledby="price-title" className={CARD}>
      <h2 id="price-title" className="text-xl font-bold text-navy">
        Price details
      </h2>
      <div className="mt-3 flex items-baseline justify-between gap-3 border-b border-line pb-3">
        <span className="font-semibold text-ink">{paidLabel}</span>
        <span className="text-lg font-extrabold text-navy">{formatMoney(price.total)}</span>
      </div>
      <dl className="mt-3 flex flex-col gap-2.5 text-sm">
        <div className="flex justify-between gap-3">
          <dt>
            <span className="text-ink">Rental fee</span>
            <span className="block text-xs text-muted">
              {formatMoney(price.unitPrice)} × {unitCountLabel(price)}
            </span>
          </dt>
          <dd className="font-semibold text-ink">{formatMoney(price.rental)}</dd>
        </div>
        {price.fees.map((fee) => (
          <div key={fee.name} className="flex justify-between gap-3">
            <dt className="text-ink">
              {fee.name}
              {fee.chargeType === "PER_UNIT" && <span className="block text-xs text-muted">Per {UNIT_WORD[price.unit]}</span>}
            </dt>
            <dd className="font-semibold text-ink">{formatMoney(fee.amount)}</dd>
          </div>
        ))}
        <div className="flex justify-between gap-3 border-t border-line pt-2.5">
          <dt className="font-bold text-navy">Total</dt>
          <dd className="font-bold text-navy">{formatMoney(price.total)}</dd>
        </div>
      </dl>
      {price.deposit && (
        <p className="mt-4 flex items-start gap-2 rounded-lg bg-subtle/70 p-3 text-xs text-ink">
          <Info aria-hidden="true" className="mt-0.5 size-3.5 shrink-0 text-muted" />
          <span>
            Refundable security deposit of <strong>{formatMoney(price.deposit)}</strong>, paid to the owner at pick-up and
            returned when the rental ends without damage. Not included in the total.
          </span>
        </p>
      )}
    </section>
  );
}
