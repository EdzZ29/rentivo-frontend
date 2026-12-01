import type { Metadata } from "next";
import { SignupPageBody } from "@/features/auth/auth-pages";

export const metadata: Metadata = {
  title: "Become an owner",
  description: "Create a Rentivo owner account to list your rentals and earn from what you own.",
};

/** Owner sign-up: creates an account that can list rentals. */
export default function OwnerSignupPage({ searchParams }: PageProps<"/owner/signup">) {
  return <SignupPageBody audience="owner" searchParams={searchParams} />;
}
