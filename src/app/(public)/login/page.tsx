import type { Metadata } from "next";
import { LoginPageBody } from "@/features/auth/auth-pages";

export const metadata: Metadata = {
  title: "Log in",
  description: "Log in to Rentivo to book rentals and track your bookings.",
};

/** Renter login. Owners log in at /owner/login, administrators at /admin. */
export default function LoginPage({ searchParams }: PageProps<"/login">) {
  return <LoginPageBody audience="renter" searchParams={searchParams} />;
}
