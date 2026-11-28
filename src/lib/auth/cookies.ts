/**
 * Session cookie names and options, shared by server code and `proxy.ts`. Both tokens live only
 * in httpOnly cookies on this site (api-conventions.md §4): never in JS-readable storage.
 */
export const ACCESS_COOKIE = "rentivo_at";
export const REFRESH_COOKIE = "rentivo_rt";

/** Drop the access cookie a little before the token expires, so a refresh happens first. */
const ACCESS_EARLY_EXPIRY_S = 30;

export interface CookieSpec {
  name: string;
  value: string;
  options: { httpOnly: true; secure: boolean; sameSite: "lax"; path: "/"; maxAge: number };
}

const options = (maxAge: number) =>
  ({ httpOnly: true, secure: process.env.NODE_ENV === "production", sameSite: "lax", path: "/", maxAge }) as const;

/** The two cookies for a session answer from the API (`AuthSession`). */
export function sessionCookies(session: {
  accessToken: string;
  expiresIn: number;
  refreshToken: string;
  refreshExpiresIn: number;
}): CookieSpec[] {
  return [
    {
      name: ACCESS_COOKIE,
      value: session.accessToken,
      options: options(Math.max(session.expiresIn - ACCESS_EARLY_EXPIRY_S, 1)),
    },
    { name: REFRESH_COOKIE, value: session.refreshToken, options: options(session.refreshExpiresIn) },
  ];
}
