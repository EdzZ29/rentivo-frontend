import Link from "next/link";
import { connection } from "next/server";
import { ArrowRight, Check, Clock } from "lucide-react";
import { SectionLoading, SectionState, loadErrorTitle } from "@/components/marketplace/section-state";
import { Skeleton } from "@/components/ui/skeleton";
import type { SubscriptionPlan } from "@/lib/api/types";
import { formatMoney } from "@/lib/format";
import { cn } from "@/lib/utils";
import { getSubscriptionPlans } from "@/services/partners";

const PERIOD: Record<SubscriptionPlan["billingPeriod"], string> = { MONTH: "month" };

/** "Free", "₱999 / month", or "Monthly subscription" when the fee is set in the partner agreement. */
export function planPrice(plan: SubscriptionPlan): string {
  if (!plan.price) return `${PERIOD[plan.billingPeriod] === "month" ? "Monthly" : "Recurring"} subscription`;
  if (Number(plan.price.amount) === 0) return "Free";
  return `${formatMoney(plan.price)} / ${PERIOD[plan.billingPeriod]}`;
}

/**
 * How the plan's commission works. Rates are never shown: Rentivo sets them out in each
 * partner's signed agreement (contractual documents).
 */
export function planCommission(plan: SubscriptionPlan): string {
  return plan.commission.negotiated
    ? "Negotiated lower commission per completed booking"
    : "Commission per completed booking";
}

export const CONTRACT_NOTE =
  "Rentivo charges a commission on every completed booking. Your commission rate, and any monthly fee, are set out in your partner agreement (contract), which you sign before your plan starts.";

function PlanCard({ plan, includes }: { plan: SubscriptionPlan; includes?: SubscriptionPlan }) {
  const open = plan.status === "AVAILABLE";
  const highlight = open && plan.recommended;
  return (
    <li
      className={cn(
        "flex flex-col rounded-[var(--radius-card)] border bg-surface p-6 sm:p-7",
        highlight ? "border-primary ring-1 ring-primary" : "border-line",
      )}
    >
      <div className="flex items-start justify-between gap-3">
        <div>
          <h3 className="text-lg font-bold text-navy">{plan.name}</h3>
          <p className="mt-0.5 text-sm text-muted">{plan.tagline}</p>
        </div>
        {open ? (
          <span className="shrink-0 rounded-full bg-success-soft px-2.5 py-1 text-xs font-semibold text-success">Available now</span>
        ) : (
          <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-subtle px-2.5 py-1 text-xs font-semibold text-muted">
            <Clock aria-hidden="true" className="size-3.5" />
            Coming soon
          </span>
        )}
      </div>

      <p className={cn("mt-5 font-extrabold text-navy", plan.price ? "text-3xl" : "text-xl")}>{planPrice(plan)}</p>
      <p className="mt-1 text-sm font-medium text-ink">{planCommission(plan)}</p>

      <ul className="mt-5 flex flex-1 flex-col gap-2.5 border-t border-line pt-5 text-sm text-ink">
        {includes && (
          <li className="flex items-start gap-2 font-semibold">
            <Check aria-hidden="true" className="mt-0.5 size-4 shrink-0 text-primary" />
            Everything in {includes.name.replace(/ Partner$/, "")}
          </li>
        )}
        {plan.features.map((feature) => (
          <li key={feature.key} className="flex items-start gap-2">
            <Check aria-hidden="true" className="mt-0.5 size-4 shrink-0 text-primary" />
            {feature.label}
          </li>
        ))}
      </ul>

      {open ? (
        <Link
          href={`/owner/signup?plan=${encodeURIComponent(plan.code)}`}
          className="group mt-7 inline-flex h-11 items-center justify-center gap-2 rounded-full bg-navy px-5 text-sm font-bold text-white transition-colors hover:bg-primary"
        >
          {plan.price && Number(plan.price.amount) === 0 ? "Start free" : `Choose ${plan.name.replace(/ Partner$/, "")}`}
          <ArrowRight aria-hidden="true" className="size-4 transition-transform group-hover:translate-x-0.5" />
        </Link>
      ) : (
        <p className="mt-7 flex h-11 items-center justify-center rounded-full border border-dashed border-line text-sm font-semibold text-muted">
          Opens soon
        </p>
      )}
    </li>
  );
}

/** Live plans; an error state with "Try again" when they can't be loaded. */
export async function PartnerPlans() {
  await connection();
  let plans: SubscriptionPlan[];
  try {
    plans = await getSubscriptionPlans();
  } catch {
    return <SectionState kind="error" title={loadErrorTitle("partner plans")} className="mt-8" />;
  }
  if (plans.length === 0) return null;
  const byCode = new Map(plans.map((plan) => [plan.code, plan]));
  const openPlans = plans.filter((plan) => plan.status === "AVAILABLE").map((plan) => plan.name);

  return (
    <>
      <ul className={cn("mt-8 grid gap-5", plans.length >= 3 ? "lg:grid-cols-3" : "md:grid-cols-2")}>
        {plans.map((plan) => (
          <PlanCard key={plan.code} plan={plan} includes={plan.includesPlanCode ? byCode.get(plan.includesPlanCode) : undefined} />
        ))}
      </ul>
      <p className="mt-6 max-w-3xl text-sm text-muted">
        {CONTRACT_NOTE} You never pay commission for listing, only for completed bookings.
        {openPlans.length > 0 && openPlans.length < plans.length && (
          <> Plans marked “Coming soon” aren&apos;t open yet: every new owner starts on {openPlans.join(" or ")}.</>
        )}
      </p>
    </>
  );
}

export function PartnerPlansSkeleton() {
  return (
    <SectionLoading label="partner plans" className="mt-8">
      <div className="grid gap-5 lg:grid-cols-3">
        {Array.from({ length: 3 }, (_, index) => (
          <Skeleton key={index} className="h-[26rem] rounded-[var(--radius-card)]" />
        ))}
      </div>
    </SectionLoading>
  );
}
