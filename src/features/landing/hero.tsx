import { Suspense } from "react";
import Image from "next/image";
import { connection } from "next/server";
import { BadgeCheck, MapPin, Package, ShieldCheck } from "lucide-react";
import heroPhoto from "../../../public/hero/el-nido.webp";
import { siteConfig } from "@/config/site";
import { formatCount } from "@/lib/format";
import { MAX_LIMIT, getCategories, getPopularLocations } from "@/services/catalog";
import { HeroHeaderMode } from "./hero-header-mode";
import { HeroSearch } from "./hero-search";

/** Trust numbers derived from live data (FR-008); hidden when either source is unavailable. */
async function TrustNumbers() {
  await connection();
  let rentals: number;
  let cities: number;
  try {
    const [categories, locations] = await Promise.all([getCategories(), getPopularLocations(MAX_LIMIT)]);
    rentals = categories.reduce((sum, category) => sum + category.listingCount, 0);
    cities = locations.length;
  } catch {
    return null;
  }
  if (rentals === 0) return null;

  const citiesLabel = cities >= MAX_LIMIT ? `${MAX_LIMIT}+` : formatCount(cities);
  return (
    <ul aria-label="Rentivo in numbers" className="flex flex-wrap gap-x-6 gap-y-2 text-sm text-muted">
      <li className="inline-flex items-center gap-1.5">
        <Package aria-hidden="true" className="size-4 text-primary" />
        <span>
          <strong className="font-semibold text-ink">{formatCount(rentals)}</strong> rentals listed
        </span>
      </li>
      {cities > 0 && (
        <li className="inline-flex items-center gap-1.5">
          <MapPin aria-hidden="true" className="size-4 text-primary" />
          <span>
            <strong className="font-semibold text-ink">{citiesLabel}</strong> {cities === 1 ? "city" : "cities"}
          </span>
        </li>
      )}
      <li className="inline-flex items-center gap-1.5">
        <BadgeCheck aria-hidden="true" className="size-4 text-primary" />
        <span>Verified providers</span>
      </li>
    </ul>
  );
}

/** Slowly rotating circular badge (design reference "Watch reel" → "Verified providers"). Decorative. */
function VerifiedBadge() {
  return (
    <div aria-hidden="true" className="relative size-20 rounded-full border border-white/30 bg-navy/40 backdrop-blur-sm sm:size-28 lg:size-32">
      <svg viewBox="0 0 100 100" className="absolute inset-0 size-full animate-spin-slow">
        <defs>
          <path id="badge-circle" d="M50,50 m-36,0 a36,36 0 1,1 72,0 a36,36 0 1,1 -72,0" />
        </defs>
        <text className="fill-white text-[8.5px] font-bold uppercase">
          {/* textLength = circumference (2π·36 ≈ 226) so the phrase closes the circle without overlapping. */}
          <textPath href="#badge-circle" textLength="224" lengthAdjust="spacing">
            Verified providers • Real rentals •
          </textPath>
        </text>
      </svg>
      <span className="absolute inset-0 flex items-center justify-center">
        <ShieldCheck className="size-6 text-white sm:size-8" />
      </span>
    </div>
  );
}

/**
 * Hero (US1, FR-008; Amendment 1 FR-029/FR-031): a full-bleed photo (El Nido, Palawan — research
 * R15) behind the transparent header, the headline, the rotating "Verified providers" badge and the
 * search card, as in the design reference. A solid navy tint (no gradient) keeps white text legible.
 * Motion: content slides in (the headline never starts hidden); the photo settles in; the badge rotates.
 */
export function Hero() {
  return (
    <section aria-labelledby="hero-title" data-hero-photo className="relative isolate overflow-hidden">
      <HeroHeaderMode />
      <div aria-hidden="true" className="absolute inset-0 -z-10">
        <Image
          src={heroPhoto}
          alt=""
          fill
          priority
          sizes="100vw"
          placeholder="blur"
          className="object-cover object-[50%_35%] motion-safe:animate-[hero-zoom_18s_ease-out_both]"
        />
        <div className="absolute inset-0 bg-navy/[0.52]" />
      </div>

      <div className="relative mx-auto max-w-7xl px-4 pt-20 pb-6 sm:px-8 sm:pt-32 sm:pb-12 lg:px-10 lg:pt-40 lg:pb-16">
        <div className="absolute top-20 right-4 sm:top-32 sm:right-8 lg:top-36 lg:right-10">
          <div className="animate-in fade-in zoom-in-75 duration-700 delay-300 fill-mode-both">
            <VerifiedBadge />
          </div>
        </div>

        <p className="mb-4 hidden w-fit items-center gap-2 rounded-full border border-white/25 bg-white/10 px-3.5 py-1.5 text-sm font-medium text-white backdrop-blur-sm animate-in fade-in slide-in-from-bottom-2 duration-700 sm:inline-flex">
          <span className="size-1.5 rounded-full bg-white" />
          The rental marketplace of the Philippines
        </p>
        <h1
          id="hero-title"
          className="max-w-[12ch] text-[2.25rem] leading-[1.05] font-extrabold text-white animate-in slide-in-from-bottom-4 duration-700 sm:text-6xl lg:text-7xl"
        >
          {siteConfig.tagline.split(". ").map((line, index, lines) => (
            <span key={line} className="block">
              {index < lines.length - 1 ? `${line}.` : line}
            </span>
          ))}
        </h1>
        <p className="mt-3 max-w-xl text-[0.95rem] leading-relaxed font-medium text-white animate-in fade-in slide-in-from-bottom-4 duration-700 delay-150 fill-mode-both sm:mt-5 sm:text-lg">
          Rent cars, homes, gadgets and equipment from verified owners and businesses near you — by the hour,
          day, week or month.
        </p>

        <div className="mt-5 animate-in fade-in slide-in-from-bottom-6 duration-700 delay-200 fill-mode-both sm:mt-14 lg:mt-24">
          <HeroSearch />
        </div>
      </div>

      <div className="relative bg-canvas">
        <div className="mx-auto min-h-5 max-w-7xl px-5 pt-5 sm:px-9 lg:px-11">
          <Suspense fallback={null}>
            <TrustNumbers />
          </Suspense>
        </div>
      </div>
    </section>
  );
}
