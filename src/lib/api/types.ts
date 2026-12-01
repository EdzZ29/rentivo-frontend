/**
 * Aliases of the shared contract's schemas (generated in ./schema.d.ts by `npm run gen:api`).
 * Constitution I: API shapes are never redefined by hand.
 */
import type { components, operations } from "./schema";

type Schemas = components["schemas"];

export type Money = Schemas["Money"];
export type PriceUnit = Schemas["PriceUnit"];
export type UnitPrice = Schemas["UnitPrice"];
export type ApiImage = Schemas["Image"];
export type Category = Schemas["Category"];
export type CategorySummary = Schemas["CategorySummary"];
export type ListingCard = Schemas["ListingCard"];
export type ListingBadge = ListingCard["badges"][number];
export type ProviderProfile = Schemas["ProviderProfile"];
export type ProblemDetails = Schemas["ProblemDetails"];
export type SubscriptionPlan = Schemas["SubscriptionPlan"];
export type PartnerSubscription = Schemas["PartnerSubscription"];
export type Role = Schemas["Role"];
export type AuthUser = Schemas["AuthUser"];
export type AuthSession = Schemas["AuthSession"];
export type RegisterRequest = Schemas["RegisterRequest"];
export type LoginRequest = Schemas["LoginRequest"];
export type PromotionalChannel = Schemas["PromotionalChannel"];
export type PopularLocation =
  operations["listPopularLocations"]["responses"][200]["content"]["application/json"]["data"][number];

/** `{ data: T[] }` envelope used by the catalog's list operations. */
export interface DataList<T> {
  data: T[];
}
