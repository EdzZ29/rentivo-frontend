import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { PublicShell } from "@/components/layout/public-shell";

export const metadata: Metadata = {
  title: "Page not found",
  robots: { index: false },
};

/**
 * Branded 404 — also where links to not-yet-built pages land (spec assumptions). Rendered inside
 * the public shell so the header and footer stay available.
 */
export default function NotFound() {
  return (
    <PublicShell>
      <section className="mx-auto flex min-h-[60vh] max-w-xl flex-col items-start justify-center gap-6 px-6 py-16">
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
          className="inline-flex h-11 items-center gap-2 rounded-lg bg-navy px-5 text-sm font-semibold text-white transition-colors hover:bg-primary"
        >
          <ArrowLeft aria-hidden="true" className="size-4" />
          Back to home
        </Link>
      </section>
    </PublicShell>
  );
}
