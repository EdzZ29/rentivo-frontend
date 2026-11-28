import { Suspense } from "react";
import Link from "next/link";
import { LogOut, ShieldAlert, ShieldCheck } from "lucide-react";
import { AdminLoginForm } from "@/features/admin/admin-login-form";
import { AuthFormFallback } from "@/features/auth/auth-card";
import { adminLogoutAction } from "@/features/auth/actions";
import { getCurrentUser } from "@/lib/auth/session";

const CARD = "mx-auto w-full max-w-md rounded-[var(--radius-card)] border border-line bg-surface p-6 shadow-[var(--shadow-pop)] sm:p-8";

function LogoutButton({ label = "Log out" }: { label?: string }) {
  return (
    <form action={adminLogoutAction}>
      <button
        type="submit"
        className="inline-flex h-10 items-center gap-2 rounded-lg border border-line px-4 text-sm font-semibold text-ink transition-colors hover:bg-subtle"
      >
        <LogOut aria-hidden="true" className="size-4" />
        {label}
      </button>
    </form>
  );
}

/** Login for guests, the admin home for administrators, and a refusal for everyone else. */
async function AdminContent() {
  const user = await getCurrentUser();

  if (!user) {
    return (
      <div className={CARD}>
        <h1 className="text-2xl font-bold tracking-tight text-navy">Admin sign in</h1>
        <p className="mt-1.5 mb-6 text-sm text-muted">For Rentivo administrators only.</p>
        <AdminLoginForm />
        <p className="mt-6 text-center text-sm text-muted">
          Not an administrator?{" "}
          <Link href="/login" className="font-semibold text-primary hover:underline">
            Go to the regular login
          </Link>
        </p>
      </div>
    );
  }

  if (!user.roles.includes("ADMIN")) {
    return (
      <div className={CARD}>
        <ShieldAlert aria-hidden="true" className="size-8 text-red-600" />
        <h1 className="mt-3 text-2xl font-bold tracking-tight text-navy">Administrators only</h1>
        <p className="mt-1.5 text-sm text-muted">
          You&apos;re signed in as {user.email}, which isn&apos;t an administrator account. Log out to sign in with an
          admin account.
        </p>
        <div className="mt-6 flex flex-wrap gap-3">
          <LogoutButton label="Log out and switch account" />
          <Link
            href="/"
            className="inline-flex h-10 items-center rounded-lg px-4 text-sm font-semibold text-primary hover:underline"
          >
            Back to Rentivo
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto w-full max-w-5xl">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <p className="text-sm font-semibold text-primary">Administration</p>
          <h1 className="mt-1 text-3xl font-bold tracking-tight text-navy">Welcome, {user.fullName.split(/\s+/)[0]}</h1>
          <p className="mt-1 text-sm text-muted">Signed in as {user.email}</p>
        </div>
        <LogoutButton />
      </div>
      <div role="status" className="mt-8 flex items-start gap-3 rounded-xl border border-line bg-surface p-5">
        <ShieldCheck aria-hidden="true" className="mt-0.5 size-5 shrink-0 text-emerald-600" />
        <div>
          <p className="font-semibold text-ink">You&apos;re signed in to the admin area</p>
          <p className="mt-1 text-sm text-muted">
            Admin tools (users, listings, affiliate approvals, payouts) are the next features to build here.
          </p>
        </div>
      </div>
    </div>
  );
}

export default function AdminPage() {
  return (
    <section className="px-4 py-10 sm:py-16">
      <Suspense
        fallback={
          <div className={CARD}>
            <AuthFormFallback />
          </div>
        }
      >
        <AdminContent />
      </Suspense>
    </section>
  );
}
