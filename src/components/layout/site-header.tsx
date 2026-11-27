import Link from "next/link";
import { Logo } from "@/components/brand/logo";
import { MobileMenu } from "@/components/layout/mobile-menu";
import { authLinks, mainNav } from "@/config/site";

/** Sticky site header (FR-006). Below laptop width the links move into `MobileMenu` (FR-007). */
export function SiteHeader() {
  return (
    <header className="site-header sticky top-0 z-40 border-b border-line/70 bg-surface/85 backdrop-blur-md">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
        <Logo size={30} />

        <nav aria-label="Main" className="hidden lg:block">
          <ul className="flex items-center gap-1">
            {mainNav.map((link) => (
              <li key={link.href}>
                <Link
                  href={link.href}
                  className="inline-flex h-10 items-center rounded-full px-3.5 text-sm font-medium text-[color:var(--hdr-fg)] transition-colors hover:bg-[color:var(--hdr-hover)]"
                >
                  {link.label}
                </Link>
              </li>
            ))}
          </ul>
        </nav>

        <div className="flex items-center gap-2">
          <Link
            href={authLinks.login.href}
            className="hidden h-10 items-center rounded-full px-4 text-sm font-semibold text-[color:var(--hdr-fg)] transition-colors hover:bg-[color:var(--hdr-hover)] sm:inline-flex"
          >
            {authLinks.login.label}
          </Link>
          <Link
            href={authLinks.signup.href}
            className="hidden h-10 items-center rounded-full bg-[color:var(--hdr-cta-bg)] px-5 text-sm font-semibold text-[color:var(--hdr-cta-fg)] transition-colors hover:bg-primary hover:text-white sm:inline-flex"
          >
            {authLinks.signup.label}
          </Link>
          <div className="lg:hidden">
            <MobileMenu links={mainNav} login={authLinks.login} signup={authLinks.signup} />
          </div>
        </div>
      </div>
    </header>
  );
}
