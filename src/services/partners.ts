import "server-only";

import { cacheLife } from "next/cache";
import { apiGet } from "@/lib/api/client";
import type { DataList, SubscriptionPlan } from "@/lib/api/types";

/**
 * Partner plans (contract v0.8.0 `listSubscriptionPlans`): the hybrid commission + subscription
 * model. Prices, commission rates and features come from the API, never from this app.
 * Cached like catalog reads (60 s); errors are never cached.
 */
export async function getSubscriptionPlans(): Promise<SubscriptionPlan[]> {
  "use cache";
  cacheLife("catalog");
  const { data } = await apiGet<DataList<SubscriptionPlan>>("/subscription-plans");
  return data;
}
