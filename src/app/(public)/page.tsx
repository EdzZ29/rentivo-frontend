import type { Metadata } from "next";
import { siteConfig } from "@/config/site";
import { AffiliatePromo } from "@/features/landing/affiliate-promo";
import { Faq } from "@/features/landing/faq";
import { Hero } from "@/features/landing/hero";
import { HowItWorks } from "@/features/landing/how-it-works";
import { ListingRail, RAILS } from "@/features/landing/listing-rail";
import { OwnerBenefits } from "@/features/landing/owner-benefits";
import { PopularCategories } from "@/features/landing/popular-categories";
import { PopularLocations } from "@/features/landing/popular-locations";
import { Testimonials } from "@/features/landing/testimonials";
import { VerifiedProviders } from "@/features/landing/verified-providers";

export const metadata: Metadata = {
  title: { absolute: `${siteConfig.name} — ${siteConfig.tagline}` },
  description: siteConfig.description,
  alternates: { canonical: "/" },
  openGraph: {
    type: "website",
    siteName: siteConfig.name,
    title: `${siteConfig.name} — ${siteConfig.tagline}`,
    description: siteConfig.description,
    url: "/",
    locale: "en_PH",
  },
  twitter: {
    card: "summary_large_image",
    title: `${siteConfig.name} — ${siteConfig.tagline}`,
    description: siteConfig.description,
  },
};

/**
 * Landing page (master spec §8 Homepage). The shell (hero, search form, editorial sections)
 * prerenders; each live data section streams in per request from the 60 s catalog cache with its
 * own loading, empty and error state (US2, US3).
 */
export default function HomePage() {
  return (
    <>
      <Hero />
      <PopularCategories />
      <ListingRail rail={RAILS.featured} />
      <ListingRail rail={RAILS.recommended} />
      <ListingRail rail={RAILS.recent} />
      <PopularLocations />
      <VerifiedProviders />
      <HowItWorks />
      <OwnerBenefits />
      <AffiliatePromo />
      <Testimonials />
      <Faq />
    </>
  );
}
