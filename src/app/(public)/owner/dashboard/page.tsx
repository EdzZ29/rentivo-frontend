import { Suspense, type ReactNode } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, CalendarCheck, Check, CircleCheck, FileClock, Handshake, LayoutList, Lock, Wallet } from "lucide-react";
import { SectionState, loadErrorTitle } from "@/components/marketplace/section-state";
import { Skeleton } from "@/components/ui/skeleton";
import { OWNER_ROUTES } from "@/features/auth/roles";
import { CARD, NotAnOwner, Notice, OwnerPage, PRIMARY_BUTTON, SECONDARY_BUTTON, requireOwner } from "@/features/owner/owner-shell";
import { planCommission, planPrice } from "@/features/partners/partner-plans";
import type { OwnerListing, OwnerProfile, PartnerSubscription } from "@/lib/api/types";
import { cn } from "@/lib/utils";
import { getMyPartnerSubscription, getOwnerListings, getOwnerProfile } from "@/services/owner";

export const metadata: Metadata = {
  title: "Owner dashboard",
  robots: { index: false, follow: false },
};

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

/** One setup module on the dashboard: numbered, with its state and actions. */
function Module({
  step,
  icon: Icon,
  title,
  done,
  locked,
  children,
  actions,
}: {
  step: number;
  icon: typeof Handshake;
  title: string;
  done: boolean;
  locked?: boolean;
  children: ReactNode;
  actions: ReactNode;
}) {
  return (
    <section aria-labelledby={`module-${step}`} className={cn(CARD, "flex flex-col", locked && "opacity-75")}>
      <div className="flex items-start justify-between gap-3">
        <span className={cn("flex size-11 items-center justify-center rounded-xl", done ? "bg-success-soft text-success" : "bg-primary-soft text-primary")}>
          {locked ? <Lock aria-hidden="true" className="size-5" /> : <Icon aria-hidden="true" className="size-5" />}
        </span>
        <span
          className={cn(
            "rounded-full px-2.5 py-1 text-xs font-semibold",
            done ? "bg-success-soft text-success" : locked ? "bg-subtle text-muted" : "bg-warning-soft text-warning",
          )}
        >
          {done ? "Done" : locked ? "Locked" : "To do"}
        </span>
      </div>
      <p className="mt-4 text-xs font-bold tracking-wider text-muted uppercase">Step {step}</p>
      <h2 id={`module-${step}`} className="mt-0.5 text-lg font-bold text-navy">
        {title}
      </h2>
      <div className="mt-1 flex-1 text-sm text-muted">{children}</div>
      <div className="mt-5 flex flex-wrap gap-3">{actions}</div>
    </section>
  );
}

function countBy(listings: OwnerListing[]) {
  return {
    live: listings.filter((item) => item.status === "PUBLISHED").length,
    review: listings.filter((item) => item.status === "PENDING_REVIEW").length,
    draft: listings.filter((item) => item.status === "DRAFT").length,
  };
}

const UPCOMING = [
  { icon: CalendarCheck, title: "Booking requests", text: "Accept or decline requests from renters." },
  { icon: Wallet, title: "Earnings", text: "Track completed bookings and payouts." },
];

async function DashboardContent({ searchParams }: { searchParams: PageProps<"/owner/dashboard">["searchParams"] }) {
  const user = await requireOwner(OWNER_ROUTES.dashboard);
  if (!user) return <NotAnOwner />;

  let data: { profile: OwnerProfile | null; subscription: PartnerSubscription | null; listings: OwnerListing[] };
  try {
    const [profile, subscription, listings] = await Promise.all([getOwnerProfile(), getMyPartnerSubscription(), getOwnerListings()]);
    data = { profile, subscription, listings };
  } catch {
    return <SectionState kind="error" title={loadErrorTitle("your dashboard")} />;
  }

  const { setup } = await searchParams;
  const onPlan = data.subscription !== null && data.subscription.status !== "CANCELLED";
  const setupDone = data.profile !== null && onPlan;
  const counts = countBy(data.listings);
  const firstName = user.fullName.split(/\s+/)[0] ?? user.fullName;

  return (
    <>
      <h1 className="text-3xl font-extrabold tracking-tight text-navy">Welcome, {firstName}</h1>
      <p className="mt-1 text-sm text-muted">
        {setupDone ? "Your Rentivo owner dashboard." : "Finish these steps to start renting out your items on Rentivo."}
      </p>

      {setup === "joined" && (
        <Notice>
          You&apos;re now a Rentivo partner. Rentivo will email your partner agreement (contract) to{" "}
          <strong className="font-semibold">{user.email}</strong>. Next: list your items.
        </Notice>
      )}
      {setup === "saved" && <Notice>Your owner profile is saved.</Notice>}

      <div className="mt-8 grid gap-6 md:grid-cols-2">
        <Module
          step={1}
          icon={Handshake}
          title="Partner setup"
          done={setupDone}
          actions={
            <Link href={OWNER_ROUTES.setup} className={setupDone ? SECONDARY_BUTTON : PRIMARY_BUTTON}>
              {setupDone ? "Edit profile" : data.profile ? "Choose your plan" : "Start partner setup"}
              {!setupDone && <ArrowRight aria-hidden="true" className="size-4" />}
            </Link>
          }
        >
          {setupDone && data.profile ? (
            <p>
              Renters see you as <strong className="font-semibold text-ink">{data.profile.displayName}</strong> ({data.profile.city}).
            </p>
          ) : (
            <p>Your owner profile, your partner plan, and the commission and partner agreement (contract) terms.</p>
          )}
        </Module>

        <Module
          step={2}
          icon={LayoutList}
          title="List your items"
          done={data.listings.length > 0}
          locked={!setupDone}
          actions={
            setupDone ? (
              <>
                <Link href={OWNER_ROUTES.newListing} className={PRIMARY_BUTTON}>
                  Add a listing <ArrowRight aria-hidden="true" className="size-4" />
                </Link>
                {data.listings.length > 0 && (
                  <Link href={OWNER_ROUTES.listings} className={SECONDARY_BUTTON}>
                    Manage listings
                  </Link>
                )}
              </>
            ) : (
              <span className="text-sm font-medium text-muted">Complete step 1 first.</span>
            )
          }
        >
          {data.listings.length > 0 ? (
            <p>
              {counts.live} live · {counts.review} in review · {counts.draft} draft{counts.draft === 1 ? "" : "s"}
            </p>
          ) : (
            <p>Add what you rent out, with its pricing and your rental rules. Rentivo reviews each listing before it goes public.</p>
          )}
        </Module>
      </div>

      <div className="mt-6 grid gap-6 lg:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)]">
        {data.subscription ? (
          <PlanCard subscription={data.subscription} email={user.email} />
        ) : (
          <section className={CARD}>
            <h2 className="text-xl font-bold text-navy">No partner plan yet</h2>
            <p className="mt-2 text-sm text-muted">
              Choose your plan in the partner setup. Rentivo charges a commission on every completed booking, set out in a
              partner agreement (contract).
            </p>
            <Link href="/partners#plans" className="mt-4 inline-flex text-sm font-semibold text-primary hover:underline">
              Compare partner plans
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
      <div className="mt-8 grid gap-6 md:grid-cols-2">
        <Skeleton className="h-60 rounded-[var(--radius-card)]" />
        <Skeleton className="h-60 rounded-[var(--radius-card)]" />
      </div>
    </div>
  );
}

/** Owner dashboard: where owners land after signing up or logging in. Setup modules, plan, listings. */
export default function OwnerDashboardPage({ searchParams }: PageProps<"/owner/dashboard">) {
  return (
    <OwnerPage back={false}>
      <Suspense fallback={<DashboardSkeleton />}>
        <DashboardContent searchParams={searchParams} />
      </Suspense>
    </OwnerPage>
  );
}
