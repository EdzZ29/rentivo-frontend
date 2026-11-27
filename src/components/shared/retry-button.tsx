"use client";

import { useTransition } from "react";
import { useRouter } from "next/navigation";
import { RefreshCw } from "lucide-react";
import { cn } from "@/lib/utils";

/**
 * "Try again" for a failed data section. With JavaScript it re-renders the server components in
 * place (`router.refresh()`, keeps scroll); without JavaScript the link reloads the page.
 */
export function RetryButton({ className }: { className?: string }) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();

  return (
    <a
      href=""
      role="button"
      aria-disabled={pending || undefined}
      onClick={(event) => {
        event.preventDefault();
        if (pending) return;
        startTransition(() => router.refresh());
      }}
      className={cn(
        "inline-flex min-h-9 items-center gap-2 rounded-md border border-line bg-surface px-3 text-sm font-medium text-ink hover:bg-subtle",
        pending && "opacity-70",
        className,
      )}
    >
      <RefreshCw aria-hidden="true" className={cn("size-4", pending && "animate-spin")} />
      {pending ? "Trying again…" : "Try again"}
    </a>
  );
}
