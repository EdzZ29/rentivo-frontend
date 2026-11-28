import type { ReactNode } from "react";
import { SiteFooter } from "@/components/layout/site-footer";
import { SiteHeader } from "@/components/layout/site-header";
import { CookieConsent } from "@/components/shared/cookie-consent";

/**
 * Shell for every page visitors see: skip link, site header, main content, footer (research R9).
 * Used by the public layout and by the root not-found page, so the header is on every page.
 */
export function PublicShell({ children }: { children: ReactNode }) {
  return (
    <>
      <a
        href="#main"
        className="sr-only z-50 rounded-lg bg-surface px-4 py-2 font-medium text-primary focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:shadow-[var(--shadow-pop)]"
      >
        Skip to content
      </a>
      <SiteHeader />
      <main id="main" tabIndex={-1} className="outline-none">
        {children}
      </main>
      <SiteFooter />
      <CookieConsent />
    </>
  );
}
