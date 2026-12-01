import { Suspense } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import { ChevronRight, Clock, MapPin, ShieldCheck, Star } from "lucide-react";
import { CardImage } from "@/components/marketplace/card-image";
import { ProviderCard } from "@/components/marketplace/provider-card";
import { SectionState, loadErrorTitle } from "@/components/marketplace/section-state";
import { Skeleton } from "@/components/ui/skeleton";
import { BookingBox } from "@/features/booking/booking-box";
import { bookingModeFor } from "@/features/browse/booking-modes";
import type { ListingDetail } from "@/lib/api/types";
import { formatMoney, formatPrice, formatRating } from "@/lib/format";
import { getCategories, getListing } from "@/services/catalog";

const CONTAINER = "mx-auto w-full max-w-7xl px-4 sm:px-6 lg:px-8";
const CARD = "rounded-[var(--radius-card)] border border-line bg-surface p-5 shadow-[var(--shadow-card)] sm:p-6";

export async function generateMetadata({ params }: PageProps<"/rentals/[slug]">): Promise<Metadata> {
  const { slug } = await params;
  const listing = await getListing(slug).catch(() => null);
  return listing
    ? { title: listing.title, description: listing.description.slice(0, 160) }
    : { title: "Rental not found", robots: { index: false } };
}

const hours = (value: number) => (value % 24 === 0 ? `${value / 24} day${value === 24 ? "" : "s"}` : `${value} hour${value === 1 ? "" : "s"}`);

/** Today in Manila (the API's clock), `YYYY-MM-DD`. */
const manilaToday = () => new Date().toLocaleDateString("en-CA", { timeZone: "Asia/Manila" });

function Gallery({ listing }: { listing: ListingDetail }) {
  const [cover, ...rest] = listing.images;
  return (
    <div className="grid gap-3 sm:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]">
      <div className="relative aspect-[4/3] overflow-hidden rounded-[var(--radius-card)] bg-subtle sm:row-span-2">
        <CardImage src={cover.url} alt={cover.alt ?? listing.title} sizes="(min-width: 1024px) 640px, 100vw" preload />
      </div>
      {rest.slice(0, 2).map((image) => (
        <div key={image.url} className="relative hidden aspect-[4/3] overflow-hidden rounded-[var(--radius-card)] bg-subtle sm:block">
          <CardImage src={image.url} alt={image.alt ?? listing.title} sizes="320px" />
        </div>
      ))}
    </div>
  );
}

async function ListingContent({ params }: { params: PageProps<"/rentals/[slug]">["params"] }) {
  await connection();
  const { slug } = await params;
  let listing: ListingDetail | null;
  let categories;
  try {
    [listing, categories] = await Promise.all([getListing(slug), getCategories()]);
  } catch {
    return <SectionState kind="error" title={loadErrorTitle("this rental")} />;
  }
  if (!listing) notFound();

  const mode = bookingModeFor(categories, listing.category.slug, listing.subcategory?.slug);
  const headline = listing.prices[0];

  return (
    <>
      <nav aria-label="Breadcrumb" className="mb-4 flex flex-wrap items-center gap-1 text-sm text-muted">
        <Link href="/rentals" className="hover:text-ink">
          Rentals
        </Link>
        <ChevronRight aria-hidden="true" className="size-3.5" />
        <Link href={`/rentals?category=${listing.category.slug}`} className="hover:text-ink">
          {listing.category.name}
        </Link>
      </nav>

      <div className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_380px]">
        <div className="flex min-w-0 flex-col gap-6">
          <Gallery listing={listing} />
          <div>
            <h1 className="text-3xl font-extrabold tracking-tight text-navy">{listing.title}</h1>
            <p className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-muted">
              <span className="inline-flex items-center gap-1">
                <MapPin aria-hidden="true" className="size-4" /> {listing.area}, {listing.city}
              </span>
              <span className="inline-flex items-center gap-1">
                <Star aria-hidden="true" className="size-4 fill-amber-400 text-amber-400" />
                {listing.reviewCount > 0 ? `${formatRating(listing.rating)} (${listing.reviewCount})` : "New"}
              </span>
              {listing.subcategory && <span>{listing.subcategory.name}</span>}
            </p>
          </div>

          <section aria-labelledby="about-title" className={CARD}>
            <h2 id="about-title" className="text-lg font-bold text-navy">
              About this rental
            </h2>
            <p className="mt-2 text-sm whitespace-pre-line text-ink">{listing.description}</p>
            {listing.attributes.length > 0 && (
              <dl className="mt-5 grid gap-3 border-t border-line pt-5 sm:grid-cols-2 lg:grid-cols-3">
                {listing.attributes.map((attribute) => (
                  <div key={attribute.key}>
                    <dt className="text-xs text-muted">{attribute.label}</dt>
                    <dd className="text-sm font-semibold text-ink">{attribute.displayValue}</dd>
                  </div>
                ))}
              </dl>
            )}
          </section>

          <section aria-labelledby="pricing-title" className={CARD}>
            <h2 id="pricing-title" className="text-lg font-bold text-navy">
              Pricing
            </h2>
            <ul className="mt-3 flex flex-wrap gap-2">
              {listing.prices.map((price) => (
                <li key={price.unit} className="rounded-full bg-subtle px-3 py-1.5 text-sm font-semibold text-ink">
                  {formatPrice(price)}
                </li>
              ))}
            </ul>
            {(listing.fees.length > 0 || listing.deposit) && (
              <dl className="mt-4 flex flex-col gap-2 border-t border-line pt-4 text-sm">
                {listing.fees.map((fee) => (
                  <div key={fee.name} className="flex justify-between gap-3">
                    <dt className="text-ink">{fee.name}</dt>
                    <dd className="font-semibold text-ink">
                      {formatMoney(fee.amount)}
                      {fee.chargeType === "PER_UNIT" ? " each unit" : " once"}
                    </dd>
                  </div>
                ))}
                {listing.deposit && (
                  <div className="flex justify-between gap-3">
                    <dt className="text-ink">Refundable security deposit</dt>
                    <dd className="font-semibold text-ink">{formatMoney(listing.deposit)}</dd>
                  </div>
                )}
              </dl>
            )}
          </section>

          <section aria-labelledby="rules-title" className={CARD}>
            <h2 id="rules-title" className="text-lg font-bold text-navy">
              Rental rules
            </h2>
            {(listing.minDurationHours || listing.maxDurationHours) && (
              <p className="mt-2 flex items-center gap-2 text-sm text-ink">
                <Clock aria-hidden="true" className="size-4 text-muted" />
                {listing.minDurationHours ? `Shortest rental ${hours(listing.minDurationHours)}` : "No minimum"}
                {" · "}
                {listing.maxDurationHours ? `longest ${hours(listing.maxDurationHours)}` : "no maximum"}
              </p>
            )}
            {listing.policies.length > 0 ? (
              <ul className="mt-3 flex list-disc flex-col gap-1.5 pl-5 text-sm text-ink">
                {listing.policies.map((rule) => (
                  <li key={rule}>{rule}</li>
                ))}
              </ul>
            ) : (
              <p className="mt-2 text-sm text-muted">The owner hasn&apos;t added specific rules.</p>
            )}
          </section>

          <section aria-labelledby="owner-title">
            <h2 id="owner-title" className="mb-3 text-lg font-bold text-navy">
              Your owner
            </h2>
            <div className="max-w-sm">
              <ProviderCard provider={listing.provider} />
            </div>
          </section>
        </div>

        <aside id="book" aria-label="Book this rental" className="scroll-mt-24 lg:sticky lg:top-24 lg:self-start">
          <div className={CARD}>
            {headline && (
              <p className="text-sm text-muted">
                From <span className="text-2xl font-extrabold text-navy">{formatMoney(headline.price)}</span> / {headline.unit}
              </p>
            )}
            <div className="mt-4">
              <BookingBox
                action={`/rentals/${listing.slug}/book`}
                startLabel={mode.startLabel}
                endLabel={mode.endLabel}
                withTime={mode.withTime}
                defaultStartTime={mode.defaultStartTime}
                defaultEndTime={mode.defaultEndTime}
                defaultSpanDays={mode.defaultSpanDays}
                today={manilaToday()}
              />
            </div>
            <p className="mt-4 flex items-start gap-2 text-xs text-muted">
              <ShieldCheck aria-hidden="true" className="mt-0.5 size-4 shrink-0 text-success" />
              You won&apos;t be charged yet. The owner confirms your request, and you pay at pick-up.
            </p>
          </div>
        </aside>
      </div>
    </>
  );
}

/** A public rental: photos, details, pricing, rules, owner, and the booking box. */
export default function ListingPage({ params }: PageProps<"/rentals/[slug]">) {
  return (
    <div className="bg-canvas py-8 sm:py-10">
      <div className={CONTAINER}>
        <Suspense
          fallback={
            <div aria-busy="true" className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_380px]">
              <Skeleton className="aspect-[4/3] rounded-[var(--radius-card)]" />
              <Skeleton className="h-80 rounded-[var(--radius-card)]" />
            </div>
          }
        >
          <ListingContent params={params} />
        </Suspense>
      </div>
    </div>
  );
}
