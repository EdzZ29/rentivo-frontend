import { describe, expect, it } from "vitest";
import {
  activeFilters,
  clearedSearch,
  parseSearch,
  searchTitle,
  toApiQuery,
  toHref,
  withChanges,
} from "@/features/browse/search";
import type { Category } from "@/lib/api/types";

const cars = {
  id: "c1",
  slug: "cars-and-vehicles",
  name: "Cars and Vehicles",
  iconKey: "car",
  listingCount: 13,
  subcategories: [{ id: "s1", slug: "cars-suv", name: "SUV", iconKey: "car", listingCount: 3, attributes: [] }],
  attributes: [
    { key: "year", label: "Year", type: "NUMBER", filterable: false, showOnCard: true, unit: null },
    {
      key: "transmission",
      label: "Transmission",
      type: "SINGLE_SELECT",
      filterable: true,
      showOnCard: true,
      unit: null,
      options: [
        { value: "automatic", label: "Automatic" },
        { value: "manual", label: "Manual" },
      ],
    },
    { key: "seats", label: "Seats", type: "NUMBER", filterable: true, showOnCard: true, unit: "seats" },
    { key: "withDriver", label: "With driver", type: "BOOLEAN", filterable: true, showOnCard: false, unit: null },
  ],
} as unknown as Category;
const homes = { ...cars, id: "c2", slug: "houses-and-apartments", name: "Houses and Apartments", subcategories: [], attributes: [] } as Category;
const categories = [cars, homes];

describe("parseSearch", () => {
  it("reads every landing page link unchanged", () => {
    const links: Record<string, string>[] = [
      { q: "van" },
      { category: "cars-and-vehicles" },
      { city: "Cebu City" },
      { sort: "-rating" },
      { sort: "-publishedAt" },
      { q: "car", start: "2026-12-01", end: "2026-12-03" },
    ];
    for (const query of links) {
      const { search, ignored } = parseSearch(query, categories);
      expect(ignored).toEqual([]);
      expect(new URL(toHref(search), "http://x").searchParams.toString()).toBe(new URLSearchParams(query).toString());
    }
  });

  it("drops an unknown category and attribute filters without a category", () => {
    const { search, ignored } = parseSearch({ category: "nope", "attr[seats]": "5..7" }, categories);
    expect(search.category).toBeUndefined();
    expect(search.attr).toEqual({});
    expect(ignored).toEqual(["Category", "Category filters"]);
  });

  it("drops a subcategory outside its category", () => {
    expect(parseSearch({ category: "houses-and-apartments", subcategory: "cars-suv" }, categories).ignored).toEqual(["Subcategory"]);
    expect(parseSearch({ category: "cars-and-vehicles", subcategory: "cars-suv" }, categories).search.subcategory).toBe("cars-suv");
  });

  it("swaps min and max price and defaults the unit to per day", () => {
    const { search, ignored } = parseSearch({ minPrice: "900", maxPrice: "100" }, categories);
    expect([search.minPrice, search.maxPrice, search.unit]).toEqual([100, 900, "day"]);
    expect(ignored).toEqual(["Price (min and max swapped)"]);
  });

  it("drops radius and distance sort without a location, and rounds coordinates", () => {
    expect(parseSearch({ radiusKm: "5", sort: "distance" }, categories).ignored).toEqual(["Distance", "Sort"]);
    const { search } = parseSearch({ lat: "10.31567", lng: "123.88543", sort: "distance" }, categories);
    expect([search.lat, search.lng, search.radiusKm, search.sort]).toEqual([10.316, 123.885, 10, "distance"]);
  });

  it("drops relevance sort without a keyword and a bad page number", () => {
    expect(parseSearch({ sort: "relevance", page: "abc" }, categories).ignored).toEqual(["Sort", "Page"]);
  });

  it("cleans attribute filters by type, including the form's min/max fields", () => {
    const { search, ignored } = parseSearch(
      {
        category: "cars-and-vehicles",
        "attr[transmission]": "automatic",
        "attrMin[seats]": "7",
        "attrMax[seats]": "5",
        "attr[withDriver]": "true",
        "attr[year]": "2020",
      },
      categories,
    );
    expect(search.attr).toEqual({ transmission: "automatic", seats: "5..7", withDriver: "true" });
    expect(ignored).toEqual(['Filter "year"']);
    expect(parseSearch({ category: "cars-and-vehicles", "attr[transmission]": "rocket" }, categories).ignored).toEqual(["Transmission"]);
  });

  it("trims a long keyword to 100 characters", () => {
    expect(parseSearch({ q: "x".repeat(150) }, categories).search.q).toHaveLength(100);
  });
});

describe("links and chips", () => {
  const { search } = parseSearch(
    { q: "car", category: "cars-and-vehicles", "attr[transmission]": "manual", city: "Cebu City", page: "3" },
    categories,
  );

  it("builds the catalog query with page size 20", () => {
    expect(toApiQuery(search)).toMatchObject({ q: "car", category: "cars-and-vehicles", attr: { transmission: "manual" }, page: 3, pageSize: 20 });
  });

  it("returns to page 1 on any change", () => {
    expect(withChanges(search, { city: undefined }).page).toBe(1);
  });

  it("makes one removable chip per filter; removing the category removes its filters", () => {
    const chips = activeFilters(search, categories);
    expect(chips.map((chip) => chip.label)).toEqual(["Cars and Vehicles", "Cebu City", "Transmission: Manual"]);
    expect(chips[0].href).toBe("/rentals?q=car&city=Cebu+City");
  });

  it("clear all keeps the keyword", () => {
    expect(toHref(clearedSearch(search))).toBe("/rentals?q=car");
  });

  it("titles the page after the search", () => {
    expect(searchTitle(search, categories)).toBe("Cars and Vehicles in Cebu City");
    expect(searchTitle(parseSearch({}, categories).search, categories)).toBe("Browse rentals");
  });
});
