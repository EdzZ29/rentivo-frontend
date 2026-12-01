import type { ReactNode } from "react";
import Link from "next/link";
import { redirect } from "next/navigation";
import { ArrowLeft, ArrowRight } from "lucide-react";
import { AUTH_ROUTES, OWNER_ROUTES } from "@/features/auth/roles";
import type { AuthUser } from "@/lib/api/types";
import { getCurrentUser } from "@/lib/auth/session";

export const CONTAINER = "mx-auto w-full max-w-6xl px-4 sm:px-6 lg:px-8";
export const CARD = "rounded-[var(--radius-card)] border border-line bg-surface p-6 shadow-[var(--shadow-card)]";
export const PRIMARY_BUTTON =
  "inline-flex h-11 items-center justify-center gap-2 rounded-lg bg-navy px-5 text-sm font-semibold text-white transition-colors hover:bg-primary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary";
export const SECONDARY_BUTTON =
  "inline-flex h-11 items-center justify-center gap-2 rounded-lg border border-line bg-surface px-5 text-sm font-semibold text-ink transition-colors hover:border-input hover:bg-subtle focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary";

/**
 * The signed-in owner, a redirect to the owner login (back to `path`), or null for a signed-in
 * renter (the page then shows <NotAnOwner />).
 */
export async function requireOwner(path: string): Promise<AuthUser | null> {
  const user = await getCurrentUser();
  if (!user) redirect(`${AUTH_ROUTES.owner.login}?next=${encodeURIComponent(path)}`);
  return user.roles.includes("PROVIDER") ? user : null;
}

export function NotAnOwner() {
  return (
    <div className={CARD}>
      <h1 className="text-2xl font-bold text-navy">Owner dashboard</h1>
      <p className="mt-2 text-sm text-muted">This area is for owners. Your account is a renter account.</p>
      <Link href={AUTH_ROUTES.owner.signup} className={`${PRIMARY_BUTTON} mt-5`}>
        Become an owner <ArrowRight aria-hidden="true" className="size-4" />
      </Link>
    </div>
  );
}

/** Page frame for owner pages: canvas background, container, and a link back to the dashboard. */
export function OwnerPage({ children, back = true }: { children: ReactNode; back?: boolean }) {
  return (
    <div className="bg-canvas py-10 sm:py-14">
      <div className={CONTAINER}>
        {back && (
          <Link
            href={OWNER_ROUTES.dashboard}
            className="mb-6 inline-flex items-center gap-1.5 text-sm font-semibold text-muted hover:text-ink"
          >
            <ArrowLeft aria-hidden="true" className="size-4" /> Owner dashboard
          </Link>
        )}
        {children}
      </div>
    </div>
  );
}

export function PageHeading({ title, description, aside }: { title: string; description?: ReactNode; aside?: ReactNode }) {
  return (
    <div className="flex flex-wrap items-end justify-between gap-4">
      <div>
        <h1 className="text-3xl font-extrabold tracking-tight text-navy">{title}</h1>
        {description && <p className="mt-1 max-w-2xl text-sm text-muted">{description}</p>}
      </div>
      {aside}
    </div>
  );
}

/** Success or info banner after an action (`?saved=`, `?setup=`). */
export function Notice({ tone = "success", children }: { tone?: "success" | "error"; children: ReactNode }) {
  return (
    <p
      role="status"
      className={
        tone === "success"
          ? "mt-6 rounded-lg border border-success/25 bg-success-soft px-4 py-3 text-sm text-ink"
          : "mt-6 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800"
      }
    >
      {children}
    </p>
  );
}
