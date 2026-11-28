import { NextResponse, type NextRequest } from "next/server";
import { ACCESS_COOKIE, REFRESH_COOKIE, sessionCookies } from "@/lib/auth/cookies";

const REFRESH_TIMEOUT_MS = 5000;

/** Forwards `request` with its (modified) cookies to the render. */
function forward(request: NextRequest) {
  const headers = new Headers(request.headers);
  headers.set("cookie", request.cookies.toString());
  return NextResponse.next({ request: { headers } });
}

function apiBaseUrl(): string | null {
  const base = process.env.API_URL || process.env.NEXT_PUBLIC_API_URL;
  return base ? base.replace(/\/+$/, "") : null;
}

/**
 * Keeps a signed-in visitor signed in: when the short-lived access cookie has expired but the
 * refresh cookie is still there, exchange it for a new pair before the page renders. The new
 * cookies go on the response (browser) and on the forwarded request (this render). A rejected
 * refresh token clears both cookies, so the page renders signed out.
 */
export async function proxy(request: NextRequest) {
  const refreshToken = request.cookies.get(REFRESH_COOKIE)?.value;
  if (request.cookies.has(ACCESS_COOKIE) || !refreshToken) return NextResponse.next();

  const base = apiBaseUrl();
  if (!base) return NextResponse.next();

  let status = 0;
  let session: Parameters<typeof sessionCookies>[0] | null = null;
  try {
    const response = await fetch(`${base}/auth/refresh`, {
      method: "POST",
      headers: { "content-type": "application/json", accept: "application/json" },
      body: JSON.stringify({ refreshToken }),
      cache: "no-store",
      signal: AbortSignal.timeout(REFRESH_TIMEOUT_MS),
    });
    status = response.status;
    if (response.ok) session = await response.json();
  } catch {
    return NextResponse.next(); // API unreachable: keep the refresh cookie and try again next time.
  }

  if (!session) {
    if (status !== 401) return NextResponse.next();
    request.cookies.delete(REFRESH_COOKIE);
    const response = forward(request);
    response.cookies.delete(REFRESH_COOKIE);
    return response;
  }

  const cookies = sessionCookies(session);
  for (const cookie of cookies) request.cookies.set(cookie.name, cookie.value);
  const response = forward(request);
  for (const cookie of cookies) response.cookies.set(cookie.name, cookie.value, cookie.options);
  return response;
}

export const config = {
  matcher: [
    {
      // Pages only: not static files, images or metadata, and not prefetches (they would race).
      source: "/((?!api|_next/static|_next/image|media|favicon.ico|icon.png|apple-icon.png|opengraph-image.png|robots.txt|sitemap.xml).*)",
      missing: [
        { type: "header", key: "next-router-prefetch" },
        { type: "header", key: "purpose", value: "prefetch" },
      ],
    },
  ],
};
