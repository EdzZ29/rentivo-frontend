import { Suspense } from "react";
import type { Metadata } from "next";
import { SectionState, loadErrorTitle } from "@/components/marketplace/section-state";
import { Skeleton } from "@/components/ui/skeleton";
import { OWNER_ROUTES } from "@/features/auth/roles";
import { CARD, NotAnOwner, OwnerPage, PageHeading, requireOwner } from "@/features/owner/owner-shell";
import { PartnerSetupForm, type PlanChoice } from "@/features/owner/partner-setup-form";
import { planCommission, planPrice } from "@/features/partners/partner-plans";
import type { SubscriptionPlan } from "@/lib/api/types";
import { getMyPartnerSubscription, getOwnerProfile } from "@/services/owner";
import { getSubscriptionPlans } from "@/services/partners";

export const metadata: Metadata = {
  title: "Partner setup",
  robots: { index: false, follow: false },
};

const toChoice = (plan: SubscriptionPlan): PlanChoice => ({
  code: plan.code,
  name: plan.name,
  tagline: plan.tagline,
  price: planPrice(plan),
  commission: planCommission(plan),
  recommended: plan.recommended,
  free: plan.price !== null && Number(plan.price.amount) === 0,
});

async function SetupContent({ searchParams }: { searchParams: PageProps<"/owner/setup">["searchParams"] }) {
  const user = await requireOwner(OWNER_ROUTES.setup);
  if (!user) return <NotAnOwner />;

  let data;
  try {
    const [profile, subscription, plans] = await Promise.all([
      getOwnerProfile(),
      getMyPartnerSubscription(),
      getSubscriptionPlans(),
    ]);
    data = { profile, subscription, plans };
  } catch {
    return <SectionState kind="error" title={loadErrorTitle("your partner setup")} />;
  }

  const { plan } = await searchParams;
  const current = data.subscription && data.subscription.status !== "CANCELLED" ? data.subscription : null;
  return (
    <>
      <PageHeading
        title={current ? "Owner profile" : "Become a Rentivo partner"}
        description={
          current
            ? "Update what renters see about you."
            : "Set up the profile renters see, choose your plan, and accept the commission and partner agreement terms. Then you can list your items."
        }
      />
      <div className={`${CARD} mt-8`}>
        <PartnerSetupForm
          profile={data.profile}
          plans={current ? [] : data.plans.filter((item) => item.status === "AVAILABLE").map(toChoice)}
          currentPlan={current ? toChoice(current.plan) : null}
          preselectedPlan={typeof plan === "string" ? plan : null}
          email={user.email}
        />
      </div>
    </>
  );
}

/** Partner setup (owner dashboard module 1): owner profile, partner plan, commission and contract terms. */
export default function OwnerSetupPage({ searchParams }: PageProps<"/owner/setup">) {
  return (
    <OwnerPage>
      <Suspense
        fallback={
          <div aria-busy="true">
            <Skeleton className="h-9 w-72" />
            <Skeleton className="mt-8 h-[32rem] rounded-[var(--radius-card)]" />
          </div>
        }
      >
        <SetupContent searchParams={searchParams} />
      </Suspense>
    </OwnerPage>
  );
}
