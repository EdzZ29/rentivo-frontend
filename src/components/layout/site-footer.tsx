import { Suspense } from "react";
import Link from "next/link";
import { connection } from "next/server";
import { Logo } from "@/components/brand/logo";
import { Skeleton } from "@/components/ui/skeleton";
import { siteConfig, socialLinks } from "@/config/site";
import { FOOTER_LINKS } from "@/features/landing/content";
import { getPopularCategories } from "@/services/catalog";
import { CookieSettingsButton } from "@/components/shared/cookie-consent";

const LINK = "text-sm text-muted hover:text-primary";
const FOOTER_CATEGORIES = 8;

/** Top categories from live data; hidden when unavailable (FR-023). */
async function FooterCategories() {
  await connection();
  let categories;
  try {
    categories = await getPopularCategories(FOOTER_CATEGORIES);
  } catch {
    return null;
  }
  if (categories.length === 0) return null;
  return (
    <div>
      <h2 className="text-sm font-semibold text-ink">Categories</h2>
      <ul className="mt-3 grid gap-2">
        {categories.map((category) => (
          <li key={category.slug}>
            <Link href={`/rentals?${new URLSearchParams({ category: category.slug })}`} className={LINK}>
              {category.name}
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}

function FooterCategoriesLoading() {
  return (
    <div aria-hidden="true">
      <Skeleton className="h-5 w-24" />
      <div className="mt-3 grid gap-2">
        {Array.from({ length: 5 }, (_, index) => (
          <Skeleton key={index} className="h-5 w-32" />
        ))}
      </div>
    </div>
  );
}

/** Current year, rendered at request time so it never goes stale in the prerendered shell. */
async function CopyrightYear() {
  await connection();
  return <>{new Date().getFullYear()}</>;
}

/** Site footer (FR-023): brand, live top categories, link groups, social, legal, copyright. */
export function SiteFooter() {
  return (
    <footer className="border-t border-line bg-surface">
      <div className="mx-auto grid max-w-7xl gap-10 px-4 py-12 sm:px-6 md:grid-cols-[1.4fr_1fr_1fr_1fr_1fr] lg:px-8">
        <div className="max-w-xs">
          <Logo size={30} />
          <p className="mt-3 text-sm font-medium text-ink">{siteConfig.tagline}</p>
          <p className="mt-1 text-sm text-muted">
            The rental marketplace for vehicles, homes, gadgets and equipment across the Philippines.
          </p>
          {socialLinks.length > 0 && (
            <ul aria-label="Social media" className="mt-4 flex flex-wrap gap-x-4 gap-y-2">
              {socialLinks.map((link) => (
                <li key={link.label}>
                  <a href={link.href} rel="noopener noreferrer" target="_blank" className={LINK}>
                    {link.label}
                    <span className="sr-only"> (opens in a new tab)</span>
                  </a>
                </li>
              ))}
            </ul>
          )}
        </div>

        <Suspense fallback={<FooterCategoriesLoading />}>
          <FooterCategories />
        </Suspense>

        {FOOTER_LINKS.map((group) => (
          <div key={group.title}>
            <h2 className="text-sm font-semibold text-ink">{group.title}</h2>
            <ul className="mt-3 grid gap-2">
              {group.links.map((link) => (
                <li key={link.href}>
                  <Link href={link.href} className={LINK}>
                    {link.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>
      <div className="border-t border-line">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3 px-4 py-5 text-sm text-muted sm:px-6 lg:px-8">
          <p>
            © <Suspense fallback={null}>
              <CopyrightYear />
            </Suspense> {siteConfig.name}. All rights reserved.
          </p>
          <CookieSettingsButton className="font-medium text-muted underline-offset-4 hover:text-ink hover:underline" />
        </div>
      </div>
    </footer>
  );
}
