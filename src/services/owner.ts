import "server-only";

import { cookies } from "next/headers";
import { apiRequest } from "@/lib/api/client";
import { isApiError } from "@/lib/api/errors";
import type { PartnerSubscription } from "@/lib/api/types";
import { ACCESS_COOKIE } from "@/lib/auth/cookies";

/**
 * The signed-in owner's partner plan (contract `getMyPartnerSubscription`). Null when the account
 * has no plan (404). Other failures are thrown so the page can show an error. Never cached.
 */
export async function getMyPartnerSubscription(): Promise<PartnerSubscription | null> {
  const accessToken = (await cookies()).get(ACCESS_COOKIE)?.value;
  if (!accessToken) return null;
  try {
    return await apiRequest<PartnerSubscription>("partner-subscriptions/me", { accessToken, quietClientErrors: true });
  } catch (error) {
    if (isApiError(error) && error.status === 404) return null;
    throw error;
  }
}
