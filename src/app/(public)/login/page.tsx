import { Suspense } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { AuthCard, AuthFormFallback } from "@/features/auth/auth-card";
import { LoginForm } from "@/features/auth/login-form";
import { parseRole, safeNextPath } from "@/features/auth/roles";
import { getCurrentUser } from "@/lib/auth/session";

export const metadata: Metadata = {
  title: "Log in",
  description: "Log in to Rentivo as a renter, owner or affiliate.",
};

async function LoginContent({ searchParams }: { searchParams: PageProps<"/login">["searchParams"] }) {
  const params = await searchParams;
  const next = safeNextPath(params.next);
  if (await getCurrentUser()) redirect(next ?? "/");
  const role = parseRole(params.role) ?? "renter";

  return (
    <>
      <LoginForm defaultRole={role} next={next} />
      <p className="mt-6 text-center text-sm text-muted">
        New to Rentivo?{" "}
        <Link href={role === "renter" ? "/signup" : `/signup?role=${role}`} className="font-semibold text-primary hover:underline">
          Create an account
        </Link>
      </p>
    </>
  );
}

export default function LoginPage({ searchParams }: PageProps<"/login">) {
  return (
    <AuthCard title="Welcome back" description="Log in to manage your rentals, bookings and referrals.">
      <Suspense fallback={<AuthFormFallback />}>
        <LoginContent searchParams={searchParams} />
      </Suspense>
    </AuthCard>
  );
}
