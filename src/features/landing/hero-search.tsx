import { Suspense } from "react";
import { connection } from "next/server";
import { LayoutGrid } from "lucide-react";
import { CategoryIcon } from "@/components/brand/category-icon";
import { ChipScroller } from "@/components/shared/chip-scroller";
import type { Category } from "@/lib/api/types";
import { MAX_LIMIT, getCategories, getPopularCategories, getPopularLocations } from "@/services/catalog";
import { SearchForm } from "./search-enhancer";
import { loadSection } from "./section";

const CITY_LIST_ID = "search-cities";

const PILL =
  "inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-full border border-line bg-surface px-3.5 text-sm font-medium whitespace-nowrap text-ink transition-colors select-none peer-[:not(:checked)]:hover:border-navy/30 peer-[:not(:checked)]:hover:bg-subtle peer-checked:border-navy peer-checked:bg-navy peer-checked:text-white peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-primary";

function Pill({
  value,
  label,
  iconKey,
  defaultChecked,
}: {
  value: string;
  label: string;
  iconKey?: string;
  defaultChecked?: boolean;
}) {
  return (
    <label className="relative shrink-0">
      <input type="radio" name="category" value={value} defaultChecked={defaultChecked} className="peer sr-only" />
      <span className={PILL}>
        {iconKey ? (
          <CategoryIcon iconKey={iconKey} className="size-4" />
        ) : (
          <LayoutGrid aria-hidden="true" className="size-4" />
        )}
        {label}
      </span>
    </label>
  );
}

/**
 * Category choices as pill-shaped radio options (Amendment 1, FR-029): "All" first, then every
 * live category, most popular first. Native radios work without JavaScript and form a labelled
 * group for assistive technology.
 */
function CategoryPills({ categories }: { categories: Pick<Category, "slug" | "name" | "iconKey">[] }) {
  return (
    <fieldset className="mb-3 min-w-0 sm:mb-4">
      <legend className="sr-only">Category</legend>
      <ChipScroller className="-mx-1 -my-1.5 flex gap-2 px-1 py-1.5">
        <Pill value="" label="All" defaultChecked />
        {categories.map((category) => (
          <Pill key={category.slug} value={category.slug} label={category.name} iconKey={category.iconKey} />
        ))}
      </ChipScroller>
    </fieldset>
  );
}

/** Live categories, most popular first; hidden when categories can't be loaded (US3 AS3). */
async function CategoryField() {
  await connection();
  const result = await loadSection("search-categories", async () => {
    const [popular, all] = await Promise.all([getPopularCategories(MAX_LIMIT), getCategories()]);
    const seen = new Set(popular.map((category) => category.slug));
    return [...popular, ...all.filter((category) => !seen.has(category.slug))];
  });
  if (!result.ok || result.data.length === 0) return null;
  return <CategoryPills categories={result.data} />;
}

/** City suggestions from popular locations (non-essential: nothing on failure). */
async function CityOptions() {
  await connection();
  const result = await loadSection("search-cities", () => getPopularLocations(MAX_LIMIT));
  if (!result.ok) return null;
  return (
    <datalist id={CITY_LIST_ID}>
      {result.data.map((location) => (
        <option key={location.city} value={location.city} />
      ))}
    </datalist>
  );
}

/** Hero search: static form shell with live category pills and city suggestions streamed in. */
export function HeroSearch() {
  return (
    <SearchForm
      cityListId={CITY_LIST_ID}
      categoryField={
        <Suspense fallback={<CategoryPills categories={[]} />}>
          <CategoryField />
        </Suspense>
      }
      cityOptions={
        <Suspense fallback={null}>
          <CityOptions />
        </Suspense>
      }
    />
  );
}
