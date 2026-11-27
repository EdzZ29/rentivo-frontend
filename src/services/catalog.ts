import "server-only";

import { cacheLife } from "next/cache";
import { apiGet } from "@/lib/api/client";
import type { Category, DataList, ListingCard, PopularLocation, ProviderProfile } from "@/lib/api/types";

/**
 * Catalog reads for public pages (backend 002-marketplace-catalog, contract v0.4.0).
 * Each result is cached for up to 60 s (`cacheLife('catalog')`, FR-017). Errors are thrown out of
 * the cache scope and are never cached, so the next request retries.
 *
 * Callers that render per request must `await connection()` before calling these (research R4).
 */

/** Contract `Limit` maximum for landing-page lists. */
export const MAX_LIMIT = 24;

/** `listCategories?sort=popular` — most rentals first. */
export async function getPopularCategories(limit = 8): Promise<Category[]> {
  "use cache";
  cacheLife("catalog");
  const { data } = await apiGet<DataList<Category>>("/categories", { sort: "popular", limit });
  return data;
}

/** `listCategories` in display order — every active top-level category. */
export async function getCategories(): Promise<Category[]> {
  "use cache";
  cacheLife("catalog");
  const { data } = await apiGet<DataList<Category>>("/categories", { sort: "order" });
  return data;
}

export async function getFeaturedListings(limit = 8): Promise<ListingCard[]> {
  "use cache";
  cacheLife("catalog");
  const { data } = await apiGet<DataList<ListingCard>>("/listings/featured", { limit });
  return data;
}

export async function getRecommendedListings(limit = 8): Promise<ListingCard[]> {
  "use cache";
  cacheLife("catalog");
  const { data } = await apiGet<DataList<ListingCard>>("/listings/recommended", { limit });
  return data;
}

export async function getRecentListings(limit = 8): Promise<ListingCard[]> {
  "use cache";
  cacheLife("catalog");
  const { data } = await apiGet<DataList<ListingCard>>("/listings/recent", { limit });
  return data;
}

export async function getPopularLocations(limit = 6): Promise<PopularLocation[]> {
  "use cache";
  cacheLife("catalog");
  const { data } = await apiGet<DataList<PopularLocation>>("/locations", { limit });
  return data;
}

export async function getVerifiedProviders(limit = 8): Promise<ProviderProfile[]> {
  "use cache";
  cacheLife("catalog");
  const { data } = await apiGet<DataList<ProviderProfile>>("/providers", { verifiedOnly: true, limit });
  return data;
}
