import "server-only";

import { cacheLife } from "next/cache";
import { apiGet, type Query } from "@/lib/api/client";
import { isApiError } from "@/lib/api/errors";
import type { Category, DataList, ListingCard, ListingDetail, PopularLocation, ProviderProfile } from "@/lib/api/types";
import type { operations } from "@/lib/api/schema";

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

export type SearchResult = operations["searchListings"]["responses"][200]["content"]["application/json"];

/** `searchListings` — one page of results plus facets. Cached per distinct query for up to 60 s. */
export async function searchListings(query: Query): Promise<SearchResult> {
  "use cache";
  cacheLife("catalog");
  return apiGet<SearchResult>("/listings", query);
}

/** `getListing` — one public listing by slug, or null when it doesn't exist or isn't public. */
export async function getListing(slug: string): Promise<ListingDetail | null> {
  "use cache";
  cacheLife("catalog");
  try {
    return await apiGet<ListingDetail>(`/listings/${encodeURIComponent(slug)}`);
  } catch (error) {
    if (isApiError(error) && error.status === 404) return null;
    throw error;
  }
}
