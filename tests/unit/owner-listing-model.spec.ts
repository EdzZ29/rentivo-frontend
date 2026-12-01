import {
  attributeDefinitions,
  draftFromListing,
  emptyDraft,
  parseCoordinatePair,
  toListingInput,
  type ListingDraft,
} from "@/features/owner/listing-model";
import type { Category, CategoryAttribute, OwnerListing } from "@/lib/api/types";

const seats: CategoryAttribute = { key: "seats", label: "Seats", type: "NUMBER", options: [], unit: null, filterable: true, showOnCard: true };
const transmission: CategoryAttribute = {
  key: "transmission",
  label: "Transmission",
  type: "SINGLE_SELECT",
  options: [
    { value: "automatic", label: "Automatic" },
    { value: "manual", label: "Manual" },
  ],
  unit: null,
  filterable: true,
  showOnCard: true,
};
const withDriver: CategoryAttribute = { key: "withDriver", label: "With driver", type: "BOOLEAN", options: [], unit: null, filterable: true, showOnCard: false };
const bodyStyle: CategoryAttribute = { key: "bodyStyle", label: "Body", type: "TEXT", options: [], unit: null, filterable: false, showOnCard: false };

const cars = {
  id: "c1",
  slug: "cars-and-vehicles",
  name: "Cars and Vehicles",
  iconKey: "car",
  description: null,
  listingCount: 0,
  attributes: [seats, transmission, withDriver],
  subcategories: [{ id: "s1", slug: "cars-sedan", name: "Sedan", iconKey: "car", listingCount: 0, attributes: [bodyStyle] }],
} as Category;

const valid = (): ListingDraft => ({
  ...emptyDraft(),
  categorySlug: "cars-and-vehicles",
  subcategorySlug: "cars-sedan",
  title: "  Toyota Vios 2022 ",
  description: "Fuel-efficient sedan for city errands and weekend trips.",
  attributes: { seats: "5", transmission: "automatic", withDriver: false, bodyStyle: "" },
  city: "Cebu City",
  area: "Lahug",
  latitude: "10.333",
  longitude: "123.897",
  prices: { hour: "", day: "₱2,500", week: "15000.50", month: "" },
  deposit: "3,000",
  fees: [{ name: "Delivery", amount: "500", chargeType: "ONE_TIME" }],
  minDuration: { value: "1", unit: "days" },
  maxDuration: { value: "", unit: "days" },
  policies: ["No smoking.", "  ", "Valid ID required."],
});

describe("attributeDefinitions", () => {
  it("adds the subcategory's fields to the category's", () => {
    expect(attributeDefinitions([cars], "cars-and-vehicles", "cars-sedan").map((item) => item.key)).toEqual([
      "seats",
      "transmission",
      "withDriver",
      "bodyStyle",
    ]);
    expect(attributeDefinitions([cars], "cars-and-vehicles", "")).toHaveLength(3);
    expect(attributeDefinitions([cars], "boats", "")).toEqual([]);
  });
});

describe("toListingInput", () => {
  const definitions = attributeDefinitions([cars], "cars-and-vehicles", "cars-sedan");

  it("builds the API body: cleaned amounts, hours, typed attributes, no empty rules", () => {
    const { input, errors } = toListingInput(valid(), definitions, true);
    expect(errors).toEqual({});
    expect(input).toEqual({
      categorySlug: "cars-and-vehicles",
      subcategorySlug: "cars-sedan",
      title: "Toyota Vios 2022",
      description: "Fuel-efficient sedan for city errands and weekend trips.",
      attributes: { seats: 5, transmission: "automatic", withDriver: false },
      prices: { day: "2500", week: "15000.50" },
      deposit: "3000",
      fees: [{ name: "Delivery", amount: "500", chargeType: "ONE_TIME" }],
      minDurationHours: 24,
      maxDurationHours: null,
      unitsAvailable: 1,
      city: "Cebu City",
      area: "Lahug",
      latitude: 10.333,
      longitude: 123.897,
      policies: ["No smoking.", "Valid ID required."],
      submitForReview: true,
    });
  });

  it("saves a draft without a subcategory or deposit", () => {
    const { input } = toListingInput({ ...valid(), subcategorySlug: "", deposit: "" }, definitions, false);
    expect(input).toMatchObject({ subcategorySlug: null, deposit: null, submitForReview: false });
  });

  it("requires at least one price and refuses zero", () => {
    const none = toListingInput({ ...valid(), prices: { hour: "", day: "", week: "", month: "" } }, definitions, true);
    expect(none.input).toBeNull();
    expect(none.errors.prices).toMatch(/at least one price/);
    const zero = toListingInput({ ...valid(), prices: { hour: "0", day: "100", week: "", month: "" } }, definitions, true);
    expect(zero.errors).toEqual({ "prices.hour": expect.stringMatching(/more than zero/) });
  });

  it("keys errors by the API's field paths", () => {
    const { errors } = toListingInput(
      {
        ...valid(),
        title: "Car",
        latitude: "",
        attributes: { seats: "-2" },
        fees: [{ name: "x", amount: "abc", chargeType: "PER_UNIT" }],
        policies: ["ok"],
        minDuration: { value: "3", unit: "days" },
        maxDuration: { value: "12", unit: "hours" },
      },
      definitions,
      true,
    );
    expect(Object.keys(errors).sort()).toEqual(
      ["attributes.seats", "fees.0.amount", "fees.0.name", "latitude", "maxDurationHours", "policies.0", "title"].sort(),
    );
  });
});

describe("draftFromListing", () => {
  it("turns a saved listing back into form values", () => {
    const listing = {
      id: "l1",
      slug: "toyota-vios-abc123",
      status: "DRAFT",
      editable: true,
      title: "Toyota Vios 2022",
      description: "Fuel-efficient sedan for city errands and weekend trips.",
      category: { slug: "cars-and-vehicles", name: "Cars and Vehicles" },
      subcategory: null,
      attributes: { seats: 5, withDriver: true },
      prices: { hour: null, day: { amount: "2500.00", currency: "PHP" }, week: { amount: "15000.50", currency: "PHP" }, month: null },
      deposit: null,
      fees: [{ name: "Delivery", amount: { amount: "500.00", currency: "PHP" }, chargeType: "ONE_TIME" }],
      minDurationHours: 48,
      maxDurationHours: 60,
      unitsAvailable: 2,
      city: "Cebu City",
      area: "Lahug",
      latitude: 10.333,
      longitude: 123.897,
      policies: ["No smoking."],
      createdAt: "2026-12-01T00:00:00.000Z",
      updatedAt: "2026-12-01T00:00:00.000Z",
      publishedAt: null,
    } as OwnerListing;
    const draft = draftFromListing(listing);
    expect(draft.prices).toEqual({ hour: "", day: "2500", week: "15000.50", month: "" });
    expect(draft.attributes).toEqual({ seats: "5", withDriver: true });
    expect(draft.minDuration).toEqual({ value: "2", unit: "days" });
    expect(draft.maxDuration).toEqual({ value: "60", unit: "hours" });
    expect(draft.fees[0].amount).toBe("500");
    expect(toListingInput(draft, attributeDefinitions([cars], draft.categorySlug, ""), false).errors).toEqual({});
  });
});

describe("parseCoordinatePair", () => {
  it("splits coordinates copied from Google Maps", () => {
    expect(parseCoordinatePair("10.3330, 123.8970")).toEqual({ latitude: "10.3330", longitude: "123.8970" });
    expect(parseCoordinatePair("-7.1,125.6")).toEqual({ latitude: "-7.1", longitude: "125.6" });
    expect(parseCoordinatePair("10.333")).toBeNull();
  });
});
