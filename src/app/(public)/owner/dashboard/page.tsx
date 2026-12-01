import { Suspense } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { ArrowRight, CalendarCheck, Check, CircleCheck, FileClock, LayoutList, Wallet } from "lucide-react";
import { SectionState, loadErrorTitle } from "@/components/marketplace/section-state";
import { Skeleton } from "@/components/ui/skeleton";
import { planCommission, planPrice } from "@/features/partners/partner-plans";
import type { PartnerSubscription } from "@/lib/api/types";
import { getCurrentUser } from "@/lib/auth/session";
import { getMyPartnerSubscription } from "@/services/owner";

export const metadata: Metadata = {
  title: "Owner dashboard",
  robots: { index: false, follow: false },
};

const CONTAINER = "mx-auto w-full max-w-6xl px-4 sm:px-6 lg:px-8";
const CARD = "rounded-[var(--radius-card)] border border-line bg-surface p-6 shadow-[var(--shadow-card)]";
const LOGIN = "/owner/login?next=/owner/dashboard";

const formatDate = (iso: string) =>
  new Date(iso).toLocaleDateString("en-PH", { year: "numeric", month: "long", day: "numeric", timeZone: "Asia/Manila" });

function PlanCard({ subscription, email }: { subscription: PartnerSubscription; email: string }) {
  const { plan, status } = subscription;
  return (
    <section aria-labelledby="plan-title" className={CARD}>
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <p className="text-xs font-bold tracking-wider text-muted uppercase">Your plan</p>
          <h2 id="plan-title" className="mt-1 text-xl font-bold text-navy">
            {plan.name}
          </h2>
          <p className="mt-1 text-sm text-ink">
            {planPrice(plan)} · {planCommission(plan)}
          </p>
        </div>
        {status === "ACTIVE" ? (
          <span className="inline-flex items-center gap-1.5 rounded-full bg-success-soft px-3 py-1 text-xs font-semibold text-success">
            <CircleCheck aria-hidden="true" className="size-3.5" /> Active
          </span>
        ) : status === "PENDING_AGREEMENT" ? (
          <span className="inline-flex items-center gap-1.5 rounded-full bg-warning-soft px-3 py-1 text-xs font-semibold text-warning">
            <FileClock aria-hidden="true" className="size-3.5" /> Waiting for agreement
          </span>
        ) : (
          <span className="rounded-full bg-subtle px-3 py-1 text-xs font-semibold text-muted">Cancelled</span>
        )}
      </div>

      {status === "PENDING_AGREEMENT" && (
        <p role="status" className="mt-4 rounded-lg border border-warning/25 bg-warning-soft px-3.5 py-3 text-sm text-ink">
          Rentivo will send your partner agreement (contract) to <strong className="font-semibold">{email}</strong>. It sets
          out your commission rate{plan.price && Number(plan.price.amount) === 0 ? "" : " and monthly fee"}. Your plan starts
          once it is signed.
        </p>
      )}
      {status === "ACTIVE" && subscription.agreementSignedAt && (
        <p className="mt-4 text-sm text-muted">
          Partner agreement signed on {formatDate(subscription.agreementSignedAt)}. Your commission rate is in your agreement.
        </p>
      )}

      <ul className="mt-5 grid gap-2 border-t border-line pt-5 text-sm text-ink sm:grid-cols-2">
        {plan.features.map((feature) => (
          <li key={feature.key} className="flex items-start gap-2">
            <Check aria-hidden="true" className="mt-0.5 size-4 shrink-0 text-primary" />
            {feature.label}
          </li>
        ))}
      </ul>
      <p className="mt-4 text-xs text-muted">
        Terms accepted on {formatDate(subscription.termsAcknowledgedAt)}.{" "}
        <Link href="/partners#plans" className="font-semibold text-primary hover:underline">
          Compare plans
        </Link>
      </p>
    </section>
  );
}

const UPCOMING = [
  { icon: LayoutList, title: "Listings", text: "Add your rentals with photos, prices and rules." },
  { icon: CalendarCheck, title: "Booking requests", text: "Accept or decline requests from renters." },
  { icon: Wallet, title: "Earnings", text: "Track completed bookings and payouts." },
];

async function DashboardContent() {
  const user = await getCurrentUser();
  if (!user) redirect(LOGIN);
  if (!user.roles.includes("PROVIDER")) {
    return (
      <div className={CARD}>
        <h1 className="text-2xl font-bold text-navy">Owner dashboard</h1>
        <p className="mt-2 text-sm text-muted">This dashboard is for owners. Your account is a renter account.</p>
        <Link href="/owner/signup" className="mt-5 inline-flex h-11 items-center gap-2 rounded-lg bg-navy px-5 text-sm font-semibold text-white hover:bg-primary">
          Become an owner <ArrowRight aria-hidden="true" className="size-4" />
        </Link>
      </div>
    );
  }

  let subscription: PartnerSubscription | null = null;
  let failed = false;
  try {
    subscription = await getMyPartnerSubscription();
  } catch {
    failed = true;
  }

  const firstName = user.fullName.split(/\s+/)[0] ?? user.fullName;
  return (
    <>
      <h1 className="text-3xl font-extrabold tracking-tight text-navy">Welcome, {firstName}</h1>
      <p className="mt-1 text-sm text-muted">Your Rentivo owner dashboard.</p>

      <div className="mt-8 grid gap-6 lg:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)]">
        {failed ? (
          <SectionState kind="error" title={loadErrorTitle("your partner plan")} />
        ) : subscription ? (
          <PlanCard subscription={subscription} email={user.email} />
        ) : (
          <section className={CARD}>
            <h2 className="text-xl font-bold text-navy">No partner plan yet</h2>
            <p className="mt-2 text-sm text-muted">
              Your account isn&apos;t on a partner plan. Rentivo charges a commission on every completed booking, set out in
              a partner agreement (contract).
            </p>
            <Link href="/partners#plans" className="mt-4 inline-flex text-sm font-semibold text-primary hover:underline">
              See partner plans
            </Link>
          </section>
        )}

        <section aria-labelledby="next-title" className={CARD}>
          <h2 id="next-title" className="text-lg font-bold text-navy">
            Coming to your dashboard
          </h2>
          <p className="mt-1 text-sm text-muted">These tools open soon. Nothing to set up yet.</p>
          <ul className="mt-4 flex flex-col gap-4">
            {UPCOMING.map((item) => (
              <li key={item.title} className="flex items-start gap-3">
                <span className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-primary-soft text-primary">
                  <item.icon aria-hidden="true" className="size-4" />
                </span>
                <span>
                  <span className="block text-sm font-semibold text-ink">{item.title}</span>
                  <span className="block text-sm text-muted">{item.text}</span>
                </span>
              </li>
            ))}
          </ul>
        </section>
      </div>
    </>
  );
}

function DashboardSkeleton() {
  return (
    <div aria-busy="true">
      <span role="status" className="sr-only">
        Loading your dashboard…
      </span>
      <Skeleton className="h-9 w-64" />
      <div className="mt-8 grid gap-6 lg:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)]">
        <Skeleton className="h-72 rounded-[var(--radius-card)]" />
        <Skeleton className="h-72 rounded-[var(--radius-card)]" />
      </div>
    </div>
  );
}

/** Owner dashboard: where owners land after signing up or logging in. Owners only. */
export default function OwnerDashboardPage() {
  return (
    <div className="bg-canvas py-10 sm:py-14">
      <div className={CONTAINER}>
        <Suspense fallback={<DashboardSkeleton />}>
          <DashboardContent />
        </Suspense>
      </div>
    </div>
  );
}
