import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { Logo } from "@/components/brand/logo";

export const metadata: Metadata = {
  title: "Page not found",
  robots: { index: false },
};

/** Branded 404 — also where links to not-yet-built pages land (spec assumptions). */
export default function NotFound() {
  return (
    <main id="main" className="mx-auto flex min-h-dvh max-w-xl flex-col items-start justify-center gap-6 px-6 py-16">
      <Logo size={36} />
      <div>
        <p className="text-sm font-semibold text-primary">404</p>
        <h1 className="mt-1 text-3xl font-bold tracking-tight text-navy sm:text-4xl">This page isn&apos;t available yet</h1>
        <p className="mt-3 text-base text-muted">
          The page you&apos;re looking for doesn&apos;t exist or is still being built. Head back home to search
          rentals.
        </p>
      </div>
      <Link
        href="/"
        className="inline-flex h-11 items-center gap-2 rounded-lg bg-primary px-5 text-sm font-medium text-white hover:bg-primary-hover"
      >
        <ArrowLeft aria-hidden="true" className="size-4" />
        Back to home
      </Link>
    </main>
  );
}
