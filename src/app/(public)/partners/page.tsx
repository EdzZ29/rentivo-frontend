import { Suspense } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, Building2, KeyRound, ListChecks, Megaphone, Rocket, UserPlus, type LucideIcon } from "lucide-react";
import { CardImage } from "@/components/marketplace/card-image";
import { Skeleton } from "@/components/ui/skeleton";
import { OWNER_BENEFITS } from "@/features/landing/content";
import { PartnerPlans, PartnerPlansSkeleton } from "@/features/partners/partner-plans";
import { CONTAINER } from "@/features/landing/section";
import { getCategories, getFeaturedListings } from "@/services/catalog";

export const metadata: Metadata = {
  title: "Partner with Rentivo",
  description:
    "Grow with Rentivo: earn from what you own, run your rental business, or refer customers and providers as an affiliate.",
};

const BLOB = "38% 62% 57% 43% / 34% 42% 58% 66%";
const BUTTON = "group inline-flex h-12 items-center gap-2 rounded-full px-6 text-sm font-bold transition-colors";

/** Photo collage in an organic shape: live featured rentals (design reference: blob image). */
async function PartnerCollage() {
  let photos: { src: string; alt: string }[];
  try {
    photos = (await getFeaturedListings(4)).map((listing) => ({ src: listing.image.url, alt: listing.image.alt || listing.title }));
  } catch {
    photos = [];
  }
  if (photos.length < 4) {
    photos = ["toyota-fortuner", "nissan-navara-ve", "toyota-avanza", "mitsubishi-montero-sport"].map((name) => ({
      src: `/car/${name}.webp`,
      alt: "Rental vehicle",
    }));
  }
  return (
    <div className="grid h-full grid-cols-2 gap-3 p-12 sm:p-16">
      {photos.slice(0, 4).map((photo, index) => (
        <div
          key={photo.src}
          className={`relative overflow-hidden rounded-2xl bg-surface shadow-[var(--shadow-card)] ${index % 2 === 1 ? "translate-y-6" : ""}`}
        >
          <CardImage src={photo.src} alt={photo.alt} sizes="(min-width: 1024px) 220px, 40vw" preload={index === 0} />
        </div>
      ))}
    </div>
  );
}

/** Live catalog numbers (never made-up ratings or reviews). */
async function CatalogStats() {
  let rentals = 0;
  let categories = 0;
  try {
    const list = await getCategories();
    categories = list.length;
    rentals = list.reduce((sum, category) => sum + category.listingCount, 0);
  } catch {
    return null;
  }
  if (rentals === 0) return null;
  return (
    <p className="mt-8 inline-flex flex-wrap items-center gap-x-3 gap-y-1 rounded-full border border-primary/30 bg-surface px-5 py-2.5 text-sm text-ink shadow-[var(--shadow-card)]">
      <span>
        <strong className="font-bold text-navy">{rentals.toLocaleString("en-PH")}</strong> rentals listed
      </span>
      <span aria-hidden="true" className="h-4 w-px bg-line" />
      <span>
        <strong className="font-bold text-navy">{categories}</strong> categories
      </span>
      <span aria-hidden="true" className="h-4 w-px bg-line" />
      <span>Across the Philippines</span>
    </p>
  );
}

const WAYS: { icon: LucideIcon; title: string; text: string; cta: string; href: string }[] = [
  {
    icon: KeyRound,
    title: "Rent out what you own",
    text: "List a car, condo, camera or tools you don't use every day and earn from it, on your own schedule and prices.",
    cta: "List your rentals",
    href: "/owner/signup",
  },
  {
    icon: Building2,
    title: "Grow your rental business",
    text: "Bring your fleet or properties to more customers, with listings, bookings and earnings in one place. Business tools for teams and locations are on the way.",
    cta: "Start as a provider",
    href: "/owner/signup",
  },
  {
    icon: Megaphone,
    title: "Refer and earn",
    text: "Creators, communities and travel agents earn commissions when the renters and owners they refer complete bookings.",
    cta: "Join the affiliate program",
    href: "/affiliates",
  },
];

const STEPS: { icon: LucideIcon; title: string; text: string }[] = [
  { icon: UserPlus, title: "Create your account", text: "Sign up free and choose how you'll partner: owner, business or affiliate." },
  { icon: ListChecks, title: "Set up your listings", text: "Add photos, prices per hour, day, week or month, and your rental rules." },
  { icon: Rocket, title: "Start earning", text: "Get booking requests from verified customers and grow with every rental." },
];

/** Partner with Rentivo: owners, businesses and affiliates. */
export default function PartnersPage() {
  return (
    <>
      <section aria-labelledby="partners-title" className="overflow-hidden bg-surface py-14 sm:py-20">
        <div className={`${CONTAINER} grid items-center gap-12 lg:grid-cols-[1.1fr_1fr]`}>
          <div>
            <h1 id="partners-title" className="text-4xl font-extrabold tracking-tight text-navy sm:text-5xl lg:text-6xl">
              <span className="text-primary">Partner</span> with Rentivo
            </h1>
            <p className="mt-5 max-w-xl text-base leading-relaxed text-ink sm:text-lg">
              Grow with Rentivo. Whether you want to earn from things you already own, grow a rental business, or refer
              customers as a creator or travel agent, we give you the tools and support to succeed. Partnering is
              simple, rewarding and built to last.
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <a href="#ways" className={`${BUTTON} bg-primary text-white hover:bg-primary-hover`}>
                Learn more
              </a>
              <Link href="/owner/signup" className={`${BUTTON} border border-line text-navy hover:bg-subtle`}>
                Become a provider
                <ArrowRight aria-hidden="true" className="size-4 transition-transform group-hover:translate-x-0.5" />
              </Link>
            </div>
            <Suspense fallback={<Skeleton className="mt-8 h-11 w-80 rounded-full" />}>
              <CatalogStats />
            </Suspense>
          </div>

          <div className="relative mx-auto aspect-square w-full max-w-[34rem]">
            <div aria-hidden="true" className="absolute inset-0 translate-x-4 translate-y-4 rotate-12 bg-primary/25" style={{ borderRadius: BLOB }} />
            <div className="absolute inset-0 overflow-hidden bg-primary-soft" style={{ borderRadius: BLOB }}>
              <Suspense fallback={null}>
                <PartnerCollage />
              </Suspense>
            </div>
          </div>
        </div>
      </section>

      <section id="ways" aria-labelledby="ways-title" className="scroll-mt-20 py-14 sm:py-20">
        <div className={CONTAINER}>
          <p className="text-sm font-semibold text-primary">Ways to partner</p>
          <h2 id="ways-title" className="mt-2 text-3xl font-extrabold text-navy sm:text-4xl">
            Choose how you grow with Rentivo
          </h2>
          <ul className="mt-8 grid gap-5 md:grid-cols-3">
            {WAYS.map((way) => (
              <li key={way.title} className="flex flex-col rounded-[var(--radius-card)] border border-line bg-surface p-6 sm:p-7">
                <span className="flex size-12 items-center justify-center rounded-2xl bg-primary-soft text-primary">
                  <way.icon aria-hidden="true" className="size-6" />
                </span>
                <h3 className="mt-5 text-lg font-bold text-navy">{way.title}</h3>
                <p className="mt-2 flex-1 text-sm leading-relaxed text-muted">{way.text}</p>
                <Link href={way.href} className="group mt-6 inline-flex items-center gap-1.5 text-sm font-semibold text-primary hover:underline">
                  {way.cta}
                  <ArrowRight aria-hidden="true" className="size-4 transition-transform group-hover:translate-x-0.5" />
                </Link>
              </li>
            ))}
          </ul>
        </div>
      </section>

      <section id="plans" aria-labelledby="plans-title" className="scroll-mt-20 pb-14 sm:pb-20">
        <div className={CONTAINER}>
          <p className="text-sm font-semibold text-primary">Partner plans</p>
          <h2 id="plans-title" className="mt-2 text-3xl font-extrabold text-navy sm:text-4xl">
            Start free, upgrade as you grow
          </h2>
          <p className="mt-3 max-w-2xl text-base text-ink">
            List your rentals for free and pay a small commission only when a booking is completed. Paid plans add tools
            for growing rental businesses.
          </p>
          <Suspense fallback={<PartnerPlansSkeleton />}>
            <PartnerPlans />
          </Suspense>
        </div>
      </section>

      <section aria-labelledby="why-title" className="pb-14 sm:pb-20">
        <div className={CONTAINER}>
          <div className="rounded-[var(--radius-hero)] bg-navy p-6 text-white sm:p-12">
            <h2 id="why-title" className="text-3xl font-extrabold sm:text-4xl">
              Why partner with Rentivo
            </h2>
            <ul className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              {OWNER_BENEFITS.map((benefit) => (
                <li key={benefit.title} className="rounded-2xl border border-white/15 bg-white/[0.04] p-5">
                  <benefit.icon aria-hidden="true" className="size-6 text-primary-soft" />
                  <h3 className="mt-3 font-semibold">{benefit.title}</h3>
                  <p className="mt-1 text-sm text-white/80">{benefit.text}</p>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </section>

      <section aria-labelledby="steps-title" className="pb-16 sm:pb-24">
        <div className={CONTAINER}>
          <h2 id="steps-title" className="text-3xl font-extrabold text-navy sm:text-4xl">
            Get started in three steps
          </h2>
          <ol className="mt-8 grid gap-5 md:grid-cols-3">
            {STEPS.map((step, index) => (
              <li key={step.title} className="rounded-[var(--radius-card)] border border-line bg-surface p-6">
                <div className="flex items-center gap-3">
                  <span className="flex size-10 items-center justify-center rounded-full bg-navy text-sm font-bold text-white">{index + 1}</span>
                  <step.icon aria-hidden="true" className="size-5 text-primary" />
                </div>
                <h3 className="mt-4 font-semibold text-ink">{step.title}</h3>
                <p className="mt-1 text-sm text-muted">{step.text}</p>
              </li>
            ))}
          </ol>
          <div className="mt-12 flex flex-col items-start justify-between gap-5 rounded-[var(--radius-card)] bg-primary-soft p-6 sm:flex-row sm:items-center sm:p-8">
            <div>
              <p className="text-xl font-bold text-navy">Ready to grow with Rentivo?</p>
              <p className="mt-1 text-sm text-ink">Create your free account and list your first rental today.</p>
            </div>
            <Link href="/owner/signup" className={`${BUTTON} bg-navy text-white hover:bg-primary`}>
              Get started
              <ArrowRight aria-hidden="true" className="size-4 transition-transform group-hover:translate-x-0.5" />
            </Link>
          </div>
        </div>
      </section>
    </>
  );
}
