"use client";

import Link from "next/link";
import { RefreshCw } from "lucide-react";

/**
 * Route-level fallback for unexpected render errors in public pages (constitution V). Data
 * sections handle API failures themselves; this only catches what they don't. No error details
 * are shown.
 */
export default function PublicError({ retry }: { error: unknown; retry: () => void }) {
  return (
    <div role="alert" className="mx-auto flex max-w-xl flex-col items-start gap-5 px-6 py-20">
      <h1 className="text-2xl font-bold tracking-tight text-navy sm:text-3xl">Something went wrong</h1>
      <p className="text-base text-muted">
        We couldn&apos;t show this page right now. Please try again in a moment.
      </p>
      <div className="flex flex-wrap gap-3">
        <button
          type="button"
          onClick={() => retry()}
          className="inline-flex h-11 items-center gap-2 rounded-lg bg-primary px-5 text-sm font-medium text-white hover:bg-primary-hover"
        >
          <RefreshCw aria-hidden="true" className="size-4" />
          Try again
        </button>
        <Link
          href="/"
          className="inline-flex h-11 items-center rounded-lg border border-line bg-surface px-5 text-sm font-medium text-ink hover:bg-subtle"
        >
          Back to home
        </Link>
      </div>
    </div>
  );
}
