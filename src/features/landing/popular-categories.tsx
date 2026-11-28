import { Suspense } from "react";
import Link from "next/link";
import { connection } from "next/server";
import { CategoryIcon } from "@/components/brand/category-icon";
import { SectionHeader } from "@/components/marketplace/section-header";
import { SectionLoading, SectionState, loadErrorTitle } from "@/components/marketplace/section-state";
import { Skeleton } from "@/components/ui/skeleton";
import type { Category } from "@/lib/api/types";
import { formatCount } from "@/lib/format";
import { getPopularCategories } from "@/services/catalog";
import { LandingSection, loadSection } from "./section";

const ID = "categories";
const TITLE = "Popular categories";
const LIMIT = 8;
const GRID = "grid grid-cols-2 gap-3 md:grid-cols-4 sm:gap-4";
const TILE = "flex h-full min-h-36 flex-col items-start justify-between gap-4 rounded-[var(--radius-card)] border border-line bg-surface p-4 sm:p-5";

export function categoryHref(slug: string) {
  return `/rentals?${new URLSearchParams({ category: slug })}`;
}

function Header() {
  return <SectionHeader id={`${ID}-title`} title={TITLE} description="What people rent most on Rentivo" href="/rentals" linkLabel="Browse all" />;
}

export function CategoryTiles({ categories }: { categories: Category[] }) {
  return (
    <ul className={GRID}>
      {categories.map((category) => (
        <li key={category.slug}>
          <Link
            href={categoryHref(category.slug)}
            className={`${TILE} group transition-[transform,box-shadow,border-color] duration-300 ease-[var(--ease-out-soft)] hover:-translate-y-1 hover:border-transparent hover:shadow-[var(--shadow-pop)]`}
          >
            <span className="flex size-12 items-center justify-center rounded-2xl bg-primary-soft text-primary transition-colors duration-300 group-hover:bg-navy group-hover:text-white">
              <CategoryIcon iconKey={category.iconKey} className="size-6" />
            </span>
            <span className="min-w-0">
              <span className="block text-sm font-bold text-balance break-words text-ink sm:text-base">{category.name}</span>
              <span className="text-sm text-muted">
                {formatCount(category.listingCount)} {category.listingCount === 1 ? "rental" : "rentals"}
              </span>
            </span>
          </Link>
        </li>
      ))}
    </ul>
  );
}

async function Content() {
  await connection();
  const result = await loadSection(ID, () => getPopularCategories(LIMIT));
  if (!result.ok) {
    return (
      <LandingSection id={ID}>
        <Header />
        <SectionState kind="error" title={loadErrorTitle("popular categories")} />
      </LandingSection>
    );
  }
  // Popular categories show only categories with at least one rental (spec edge cases).
  const categories = result.data.filter((category) => category.listingCount > 0).slice(0, LIMIT);
  if (categories.length === 0) return null;
  return (
    <LandingSection id={ID}>
      <Header />
      <CategoryTiles categories={categories} />
    </LandingSection>
  );
}

function Loading() {
  return (
    <LandingSection id={ID}>
      <Header />
      <SectionLoading label="popular categories">
        <ul className={GRID}>
          {Array.from({ length: LIMIT }, (_, index) => (
            <li key={index} className={TILE}>
              <Skeleton className="size-12 rounded-2xl" />
              <div className="w-full">
                <Skeleton className="h-5 w-3/4" />
                <Skeleton className="mt-0.5 h-5 w-1/2" />
              </div>
            </li>
          ))}
        </ul>
      </SectionLoading>
    </LandingSection>
  );
}

/** "Popular categories" (FR-011): live, most popular first, each links to browse by category. */
export function PopularCategories() {
  return (
    <Suspense fallback={<Loading />}>
      <Content />
    </Suspense>
  );
}
