import { Suspense } from "react";
import Link from "next/link";
import { redirect } from "next/navigation";
import { ListChecks } from "lucide-react";
import type { SubscriptionPlan } from "@/lib/api/types";
import { getCurrentUser } from "@/lib/auth/session";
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
 * The plan chosen on the Partner plans page (`?plan=`), when it is open: it is carried to the
 * dashboard's partner setup. Undefined otherwise.
 */
async function ownerSignupPlan(choice: unknown): Promise<SubscriptionPlan | undefined> {
  if (typeof choice !== "string") return undefined;
  try {
    return (await getSubscriptionPlans()).find((plan) => plan.status === "AVAILABLE" && plan.code === choice);
  } catch {
    return undefined;
  }
}

/** Owner sign-up is a plain account form; the partner setup happens on the dashboard. */
function OwnerNextSteps({ plan }: { plan?: SubscriptionPlan }) {
  return (
    <section aria-labelledby="owner-steps-title" className="mb-6 rounded-xl border border-primary/20 bg-primary-soft p-4 text-sm text-navy">
      <h2 id="owner-steps-title" className="flex items-center gap-2 font-bold">
        <ListChecks aria-hidden="true" className="size-4" />
        After you sign up
      </h2>
      <ol className="mt-2 flex list-decimal flex-col gap-1 pl-5">
        <li>You go straight to your owner dashboard.</li>
        <li>
          Complete the partner setup: your owner profile and your plan{plan ? <> (<strong className="font-semibold">{plan.name}</strong> selected)</> : null}.
          Rentivo charges a commission on completed bookings, set out in a partner agreement (contract).
        </li>
        <li>List your items with their pricing and rental rules.</li>
      </ol>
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
      {audience === "owner" && <OwnerNextSteps plan={plan} />}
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
