import { Suspense } from "react";
import Link from "next/link";
import { redirect } from "next/navigation";
import { FileText } from "lucide-react";
import type { SubscriptionPlan } from "@/lib/api/types";
import { getCurrentUser } from "@/lib/auth/session";
import { planCommission, planPrice } from "@/features/partners/partner-plans";
import { getSubscriptionPlans } from "@/services/partners";
import { AuthCard, AuthFormFallback } from "./auth-card";
import { LoginForm } from "./login-form";
import { AUTH_ROUTES, safeNextPath, type Audience } from "./roles";
import { SignupForm } from "./signup-form";

type SearchParams = Promise<Record<string, string | string[] | undefined>>;

const COPY = {
  renter: {
    login: { title: "Welcome back", description: "Log in to book rentals and track your bookings." },
    signup: { title: "Create your account", description: "Rent cars, homes, gadgets and more from verified owners." },
    other: { login: "Managing your listings? Owner login", signup: "Want to list your rentals? Sign up as an owner" },
  },
  owner: {
    login: { title: "Owner login", description: "Log in to manage your listings, booking requests and earnings." },
    signup: { title: "Become an owner", description: "Create an owner account to list your rentals and start earning." },
    other: { login: "Looking to rent? Renter login", signup: "Just want to rent? Renter sign up" },
  },
} as const;

const LINK = "font-semibold text-primary hover:underline";
const other = (audience: Audience): Audience => (audience === "owner" ? "renter" : "owner");

function Footer({ question, href, label, switchHref, switchLabel }: { question: string; href: string; label: string; switchHref: string; switchLabel: string }) {
  return (
    <div className="mt-6 flex flex-col items-center gap-2 text-center text-sm text-muted">
      <p>
        {question}{" "}
        <Link href={href} className={LINK}>
          {label}
        </Link>
      </p>
      <p className="border-t border-line pt-3">
        <Link href={switchHref} className="font-medium text-muted hover:text-ink hover:underline">
          {switchLabel}
        </Link>
      </p>
    </div>
  );
}

/** Where the `next` address continues, carried over to the other auth links. */
const withNext = (href: string, next: string | null) => (next ? `${href}?next=${encodeURIComponent(next)}` : href);

async function LoginContent({ audience, searchParams }: { audience: Audience; searchParams: SearchParams }) {
  const next = safeNextPath((await searchParams).next);
  if (await getCurrentUser()) redirect(next ?? AUTH_ROUTES[audience].home);
  return (
    <>
      <LoginForm audience={audience} next={next} />
      <Footer
        question={audience === "owner" ? "New owner?" : "New to Rentivo?"}
        href={withNext(AUTH_ROUTES[audience].signup, next)}
        label={audience === "owner" ? "Create an owner account" : "Create an account"}
        switchHref={AUTH_ROUTES[other(audience)].login}
        switchLabel={COPY[audience].other.login}
      />
    </>
  );
}

/**
 * The plan an owner signs up for: the one chosen on the Partner plans page (`?plan=`) when it is
 * open, else the recommended open plan. Undefined when plans can't be loaded (the API then picks
 * its default).
 */
async function ownerSignupPlan(choice: unknown): Promise<SubscriptionPlan | undefined> {
  try {
    const open = (await getSubscriptionPlans()).filter((plan) => plan.status === "AVAILABLE");
    return (
      (typeof choice === "string" ? open.find((plan) => plan.code === choice) : undefined) ??
      open.find((plan) => plan.recommended) ??
      open[0]
    );
  } catch {
    return undefined;
  }
}

/** What becoming a provider means: the chosen plan, commission on completed bookings, and the contract. */
function ProviderTerms({ plan }: { plan?: SubscriptionPlan }) {
  return (
    <section aria-labelledby="provider-terms-title" className="mb-6 rounded-xl border border-primary/20 bg-primary-soft p-4 text-sm text-navy">
      <h2 id="provider-terms-title" className="flex items-center gap-2 font-bold">
        <FileText aria-hidden="true" className="size-4" />
        Becoming a Rentivo provider
      </h2>
      {plan && (
        <p className="mt-2">
          Your plan: <strong className="font-semibold">{plan.name}</strong> · {planPrice(plan)} · {planCommission(plan)}.{" "}
          <Link href="/partners#plans" className="font-semibold text-primary hover:underline">
            Change plan
          </Link>
        </p>
      )}
      <ul className="mt-2 flex list-disc flex-col gap-1 pl-5">
        <li>Rentivo charges a commission on every completed booking. Listing your rentals has no commission.</li>
        <li>
          Your commission rate{plan?.price && Number(plan.price.amount) === 0 ? "" : " and monthly fee"} are set out in your
          partner agreement (contract). Rentivo sends it to you, and your plan starts once it is signed.
        </li>
      </ul>
    </section>
  );
}

async function SignupContent({ audience, searchParams }: { audience: Audience; searchParams: SearchParams }) {
  const params = await searchParams;
  const next = safeNextPath(params.next);
  if (await getCurrentUser()) redirect(next ?? AUTH_ROUTES[audience].home);
  const plan = audience === "owner" ? await ownerSignupPlan(params.plan) : undefined;
  return (
    <>
      {audience === "owner" && <ProviderTerms plan={plan} />}
      <SignupForm audience={audience} next={next} planCode={plan?.code} />
      <Footer
        question={audience === "owner" ? "Already an owner?" : "Already have an account?"}
        href={withNext(AUTH_ROUTES[audience].login, next)}
        label="Log in"
        switchHref={AUTH_ROUTES[other(audience)].signup}
        switchLabel={COPY[audience].other.signup}
      />
    </>
  );
}

export function LoginPageBody({ audience, searchParams }: { audience: Audience; searchParams: SearchParams }) {
  return (
    <AuthCard {...COPY[audience].login}>
      <Suspense fallback={<AuthFormFallback />}>
        <LoginContent audience={audience} searchParams={searchParams} />
      </Suspense>
    </AuthCard>
  );
}

export function SignupPageBody({ audience, searchParams }: { audience: Audience; searchParams: SearchParams }) {
  return (
    <AuthCard {...COPY[audience].signup}>
      <Suspense fallback={<AuthFormFallback fields={3} />}>
        <SignupContent audience={audience} searchParams={searchParams} />
      </Suspense>
    </AuthCard>
  );
}
