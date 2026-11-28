import { Suspense } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, BadgeCheck, Clock, XCircle, type LucideIcon } from "lucide-react";
import { AuthFormFallback } from "@/features/auth/auth-card";
import { AffiliateApplicationForm } from "@/features/affiliates/affiliate-application-form";
import { AFFILIATE_POINTS } from "@/features/landing/content";
import { CONTAINER } from "@/features/landing/section";
import { getCurrentUser } from "@/lib/auth/session";

export const metadata: Metadata = {
  title: "Affiliate program",
  description:
    "Join the Rentivo affiliate program: share your link, refer renters and owners, and earn commissions on completed bookings.",
};

const STATUS_STYLES = {
  info: "border-primary/20 bg-primary-soft text-navy",
  success: "border-emerald-200 bg-emerald-50 text-emerald-900",
  muted: "border-line bg-subtle text-ink",
} as const;

function StatusCard({
  icon: Icon,
  title,
  text,
  tone,
}: {
  icon: LucideIcon;
  title: string;
  text: string;
  tone: keyof typeof STATUS_STYLES;
}) {
  return (
    <div role="status" className={`flex items-start gap-3 rounded-xl border p-5 ${STATUS_STYLES[tone]}`}>
      <Icon aria-hidden="true" className="mt-0.5 size-5 shrink-0" />
      <div>
        <p className="font-semibold">{title}</p>
        <p className="mt-1 text-sm opacity-90">{text}</p>
      </div>
    </div>
  );
}

/** The application area: sign-in prompt, the form, or the current application status. */
async function ApplySection({ searchParams }: { searchParams: PageProps<"/affiliates">["searchParams"] }) {
  const [user, params] = await Promise.all([getCurrentUser(), searchParams]);

  if (!user) {
    return (
      <div className="flex flex-col gap-4">
        <p className="text-sm text-muted">
          You need a free Rentivo account to apply. It only takes a minute, and we&apos;ll bring you right back here.
        </p>
        <div className="flex flex-col gap-3 sm:flex-row">
          <Link
            href="/signup?next=/affiliates"
            className="inline-flex h-11 flex-1 items-center justify-center rounded-lg bg-navy px-5 text-sm font-semibold text-white transition-colors hover:bg-primary"
          >
            Create an account
          </Link>
          <Link
            href="/login?next=/affiliates"
            className="inline-flex h-11 flex-1 items-center justify-center rounded-lg border border-line px-5 text-sm font-semibold text-ink transition-colors hover:bg-subtle"
          >
            Log in
          </Link>
        </div>
      </div>
    );
  }

  if (user.roles.includes("AFFILIATE") || user.affiliateStatus === "APPROVED") {
    return (
      <StatusCard
        icon={BadgeCheck}
        tone="success"
        title="You're a Rentivo affiliate"
        text="Your referral links, clicks and commissions will appear in your affiliate dashboard, which is coming soon."
      />
    );
  }
  if (user.affiliateStatus === "PENDING") {
    return (
      <StatusCard
        icon={Clock}
        tone="info"
        title={params.applied ? "Thanks, your application is in!" : "Your application is under review"}
        text={`We review every application and will email ${user.email} once a decision is made.`}
      />
    );
  }
  if (user.affiliateStatus === "REJECTED") {
    return (
      <StatusCard
        icon={XCircle}
        tone="muted"
        title="Your application wasn't approved"
        text="Thanks for your interest. You can keep renting and listing on Rentivo as usual."
      />
    );
  }

  return (
    <>
      <p className="mb-5 text-sm text-muted">
        Applying as <span className="font-semibold text-ink">{user.fullName}</span> ({user.email}).
      </p>
      <AffiliateApplicationForm />
    </>
  );
}

/** Affiliate program (master spec §7): what it is, how it works, and the application. */
export default function AffiliatesPage({ searchParams }: PageProps<"/affiliates">) {
  return (
    <>
      <section className="bg-primary-soft py-14 sm:py-20">
        <div className={CONTAINER}>
          <p className="text-sm font-semibold text-primary">Affiliate program</p>
          <h1 className="mt-2 max-w-2xl text-4xl font-extrabold tracking-tight text-navy sm:text-5xl">
            Share Rentivo, earn commissions
          </h1>
          <p className="mt-4 max-w-xl text-base text-ink sm:text-lg">
            Creators, communities and partners earn a commission when the renters and owners they refer complete
            bookings.
          </p>
          <a
            href="#apply"
            className="group mt-8 inline-flex h-12 items-center gap-2 rounded-full bg-navy px-6 text-sm font-bold text-white transition-colors hover:bg-primary"
          >
            Apply now
            <ArrowRight aria-hidden="true" className="size-4 transition-transform group-hover:translate-x-0.5" />
          </a>
        </div>
      </section>

      <section aria-labelledby="how-title" className="py-12 sm:py-16">
        <div className={CONTAINER}>
          <h2 id="how-title" className="text-2xl font-bold text-navy sm:text-3xl">
            How it works
          </h2>
          <ol className="mt-6 grid gap-4 sm:grid-cols-3">
            {AFFILIATE_POINTS.map((point, index) => (
              <li key={point.title} className="rounded-[var(--radius-card)] border border-line bg-surface p-6">
                <div className="flex items-center gap-3">
                  <span className="flex size-10 items-center justify-center rounded-xl bg-primary-soft text-primary">
                    <point.icon aria-hidden="true" className="size-5" />
                  </span>
                  <span className="text-sm font-semibold text-muted">Step {index + 1}</span>
                </div>
                <h3 className="mt-4 font-semibold text-ink">{point.title}</h3>
                <p className="mt-1 text-sm text-muted">{point.text}</p>
              </li>
            ))}
          </ol>
        </div>
      </section>

      <section id="apply" aria-labelledby="apply-title" className="scroll-mt-20 pb-16 sm:pb-24">
        <div className={CONTAINER}>
          <div className="mx-auto max-w-xl rounded-[var(--radius-card)] border border-line bg-surface p-6 shadow-[var(--shadow-pop)] sm:p-8">
            <h2 id="apply-title" className="text-2xl font-bold tracking-tight text-navy">
              Apply to become an affiliate
            </h2>
            <p className="mt-1.5 mb-6 text-sm text-muted">
              Tell us where you&apos;ll share Rentivo. We review every application.
            </p>
            <Suspense fallback={<AuthFormFallback fields={1} />}>
              <ApplySection searchParams={searchParams} />
            </Suspense>
          </div>
        </div>
      </section>
    </>
  );
}
