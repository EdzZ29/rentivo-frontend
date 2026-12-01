import type { Metadata } from "next";
import { LoginPageBody } from "@/features/auth/auth-pages";

export const metadata: Metadata = {
  title: "Owner login",
  description: "Log in to Rentivo as an owner to manage your listings, booking requests and earnings.",
};

/** Owner login. Only accounts registered as owners (PROVIDER) can sign in here. */
export default function OwnerLoginPage({ searchParams }: PageProps<"/owner/login">) {
  return <LoginPageBody audience="owner" searchParams={searchParams} />;
}
