import type { ListingCard, ProviderProfile } from "@/lib/api/types";

/** Test fixtures shaped by the generated contract types (not used by the app). */
export function listingFixture(overrides: Partial<ListingCard> = {}): ListingCard {
  return {
    id: "00000000-0000-4000-8000-000000000001",
    slug: "toyota-vios-2023-a1b2c3",
    title: "Toyota Vios 2023",
    subtitle: "Sedan · Automatic · 5 seats",
    category: { id: "a1000000-0000-4000-8000-000000000001", slug: "cars-and-vehicles", name: "Cars and Vehicles", iconKey: "car" },
    image: { url: "http://localhost:4000/media/demo/cars/toyota-vios.webp", alt: "Silver Toyota Vios", width: 1200, height: 900 },
    price: { unit: "DAY", price: { amount: "1800.00", currency: "PHP" } },
    rating: 4.7,
    reviewCount: 109,
    city: "Cebu City",
    area: "Banilad",
    location: { lat: 10.34, lng: 123.91 },
    provider: { id: "p1", slug: "cebu-wheels", displayName: "Cebu Wheels", type: "BUSINESS", verified: true },
    badges: ["FEATURED", "AVAILABLE_NOW", "LAST_UNIT"],
    ...overrides,
  };
}

export function providerFixture(overrides: Partial<ProviderProfile> = {}): ProviderProfile {
  return {
    id: "p1",
    slug: "cebu-wheels-rental",
    displayName: "Cebu Wheels Rental",
    type: "BUSINESS",
    verified: true,
    avatarUrl: null,
    city: "Cebu City",
    memberSince: "2024-03-01",
    listingCount: 12,
    ratingAverage: 4.8,
    reviewCount: 56,
    ...overrides,
  };
}
