import { Suspense } from "react";
import Link from "next/link";
import { Logo } from "@/components/brand/logo";
import {
  GuestActions,
  HeaderAccount,
} from "@/components/layout/header-account";
import { HeaderScrollState } from "@/components/layout/header-scroll-state";
import { RentNowLink, RentNowNav } from "@/components/layout/rent-now-nav";
import { mainNav } from "@/config/site";

/** Sticky site header (FR-006). Below laptop width the links move into `MobileMenu` (FR-007); the account area shows Log in / Sign up or the signed-in user. */
export function SiteHeader() {
  return (
    <header className="site-header sticky top-0 z-40 border-b border-line/70 bg-surface/85 backdrop-blur-md">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
        <Logo size={30} />

        <nav aria-label="Main" className="hidden lg:block">
          <ul className="flex items-center gap-1">
            <li>
              {/* Category mega menu; a plain link until it loads (or if categories are unavailable). */}
              <Suspense fallback={<RentNowLink />}>
                <RentNowNav />
              </Suspense>
            </li>
            {mainNav
              .filter((link) => link.href !== "/rentals")
              .map((link) => (
                <li key={link.href}>
                  <Link
                    href={link.href}
                    className="inline-flex h-10 items-center rounded-full px-3.5 text-sm font-medium text-[color:var(--hdr-fg)] transition-[background-color] hover:bg-[color:var(--hdr-hover)]"
                  >
                    {link.label}
                  </Link>
                </li>
              ))}
          </ul>
        </nav>

        <div className="flex items-center gap-2">
          {/* The session is read per request; guests see their links in the static shell right away. */}
          <Suspense fallback={<GuestActions />}>
            <HeaderAccount />
          </Suspense>
        </div>
      </div>
      <HeaderScrollState />
    </header>
  );
}
