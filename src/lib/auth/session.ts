import "server-only";

import { cookies } from "next/headers";
import { cache } from "react";
import { apiRequest } from "@/lib/api/client";
import { isApiError } from "@/lib/api/errors";
import type { AuthSession, AuthUser } from "@/lib/api/types";
import { ACCESS_COOKIE, REFRESH_COOKIE, sessionCookies } from "./cookies";

/** Saves a session from the API in httpOnly cookies. Server Actions and Route Handlers only. */
export async function storeSession(session: AuthSession): Promise<void> {
  const store = await cookies();
  for (const cookie of sessionCookies(session)) store.set(cookie.name, cookie.value, cookie.options);
}

/** Signs the session out on the API (best effort) and deletes the cookies. Server Actions only. */
export async function endSession(): Promise<void> {
  const store = await cookies();
  const refreshToken = store.get(REFRESH_COOKIE)?.value;
  store.delete(ACCESS_COOKIE);
  store.delete(REFRESH_COOKIE);
  if (refreshToken) {
    await apiRequest("auth/logout", { method: "POST", body: { refreshToken }, quietClientErrors: true }).catch(
      () => undefined,
    );
  }
}

/**
 * The signed-in user, or null for a guest or an expired session. `proxy.ts` refreshes the access
 * token before the page renders, so here a missing or rejected token simply means "signed out".
 * Deduplicated per request.
 */
export const getCurrentUser = cache(async (): Promise<AuthUser | null> => {
  const accessToken = (await cookies()).get(ACCESS_COOKIE)?.value;
  if (!accessToken) return null;
  try {
    return await apiRequest<AuthUser>("auth/me", { accessToken, quietClientErrors: true });
  } catch (error) {
    if (isApiError(error) && error.status === 401) return null;
    return null; // API down: render as a guest rather than failing the page (already logged).
  }
});
