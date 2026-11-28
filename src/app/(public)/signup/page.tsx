import { Suspense } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { AuthCard, AuthFormFallback } from "@/features/auth/auth-card";
import { parseRole, safeNextPath } from "@/features/auth/roles";
import { SignupForm } from "@/features/auth/signup-form";
import { getCurrentUser } from "@/lib/auth/session";

export const metadata: Metadata = {
  title: "Sign up",
  description: "Create a Rentivo account to rent, list your own rentals, or join the affiliate program.",
};

async function SignupContent({ searchParams }: { searchParams: PageProps<"/signup">["searchParams"] }) {
  const params = await searchParams;
  const next = safeNextPath(params.next);
  if (await getCurrentUser()) redirect(next ?? "/");
  // `?role=owner` (Become a provider) or `?role=affiliate` (Affiliate program) preselects that card.
  const role = parseRole(params.role);

  return (
    <>
      <SignupForm defaultRoles={role ? [role] : ["renter"]} next={next} />
      <p className="mt-6 text-center text-sm text-muted">
        Already have an account?{" "}
        <Link href={role && role !== "renter" ? `/login?role=${role}` : "/login"} className="font-semibold text-primary hover:underline">
          Log in
        </Link>
      </p>
    </>
  );
}

export default function SignupPage({ searchParams }: PageProps<"/signup">) {
  return (
    <AuthCard wide title="Create your account" description="Rent what you need, earn from what you own, or both.">
      <Suspense fallback={<AuthFormFallback fields={3} />}>
        <SignupContent searchParams={searchParams} />
      </Suspense>
    </AuthCard>
  );
}
