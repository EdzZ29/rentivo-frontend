import "server-only";

import { cookies } from "next/headers";
import { apiRequest } from "@/lib/api/client";
import { isApiError } from "@/lib/api/errors";
import type { DataList, OwnerListing, OwnerProfile, PartnerSubscription } from "@/lib/api/types";
import { ACCESS_COOKIE } from "@/lib/auth/cookies";

/** The signed-in user's access token, or null when signed out. */
export async function accessToken(): Promise<string | null> {
  return (await cookies()).get(ACCESS_COOKIE)?.value ?? null;
}

/** GET an owner resource; null on 404 (or when signed out). Other failures are thrown. Never cached. */
async function ownGet<T>(path: string): Promise<T | null> {
  const token = await accessToken();
  if (!token) return null;
  try {
    return await apiRequest<T>(path, { accessToken: token, quietClientErrors: true });
  } catch (error) {
    if (isApiError(error) && error.status === 404) return null;
    throw error;
  }
}

/** The signed-in owner's partner plan (contract `getMyPartnerSubscription`); null when not on a plan. */
export function getMyPartnerSubscription(): Promise<PartnerSubscription | null> {
  return ownGet<PartnerSubscription>("partner-subscriptions/me");
}

/** The signed-in owner's public profile (`getOwnerProfile`); null before partner setup. */
export function getOwnerProfile(): Promise<OwnerProfile | null> {
  return ownGet<OwnerProfile>("owner/profile");
}

/** The signed-in owner's listings in every status (`listOwnerListings`). */
export async function getOwnerListings(): Promise<OwnerListing[]> {
  return (await ownGet<DataList<OwnerListing>>("owner/listings"))?.data ?? [];
}

/** One of the owner's listings (`getOwnerListing`); null when it isn't theirs or doesn't exist. */
export function getOwnerListing(id: string): Promise<OwnerListing | null> {
  return ownGet<OwnerListing>(`owner/listings/${encodeURIComponent(id)}`);
}
