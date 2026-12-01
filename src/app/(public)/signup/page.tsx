import type { Metadata } from "next";
import { SignupPageBody } from "@/features/auth/auth-pages";

export const metadata: Metadata = {
  title: "Sign up",
  description: "Create a free Rentivo account to rent cars, homes, gadgets and more.",
};

/** Renter sign-up. Owners sign up at /owner/signup. */
export default function SignupPage({ searchParams }: PageProps<"/signup">) {
  return <SignupPageBody audience="renter" searchParams={searchParams} />;
}
