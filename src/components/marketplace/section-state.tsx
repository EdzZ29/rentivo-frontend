import type { ReactNode } from "react";
import { CircleAlert, Sparkles } from "lucide-react";
import { RetryButton } from "@/components/shared/retry-button";
import { cn } from "@/lib/utils";

interface SectionStateProps {
  kind: "error" | "empty";
  title: string;
  message?: string;
  className?: string;
}

/**
 * Error or empty state for one data section (FR-016). Errors are announced (`role="alert"`) and
 * offer "Try again"; raw error details are never shown.
 */
export function SectionState({ kind, title, message, className }: SectionStateProps) {
  const isError = kind === "error";
  const Icon = isError ? CircleAlert : Sparkles;
  return (
    <div
      role={isError ? "alert" : "status"}
      data-state={kind}
      className={cn(
        "flex flex-col items-start gap-3 rounded-[var(--radius-card)] border border-line bg-surface p-5 sm:flex-row sm:items-center",
        className,
      )}
    >
      <Icon aria-hidden="true" className={cn("size-5 shrink-0", isError ? "text-danger" : "text-primary")} />
      <div className="min-w-0 flex-1">
        <p className="font-medium text-ink">{title}</p>
        {message && <p className="mt-0.5 text-sm text-muted">{message}</p>}
      </div>
      {isError && <RetryButton />}
    </div>
  );
}

interface SectionLoadingProps {
  /** What is loading, e.g. "featured rentals" (announced to screen readers). */
  label: string;
  children: ReactNode;
  className?: string;
}

/** Wraps a skeleton: marks the region busy and announces what is loading. */
export function SectionLoading({ label, children, className }: SectionLoadingProps) {
  return (
    <div aria-busy="true" className={className}>
      <span role="status" className="sr-only">
        Loading {label}…
      </span>
      <div aria-hidden="true">{children}</div>
    </div>
  );
}

/** Standard error copy: "We couldn't load featured rentals." */
export function loadErrorTitle(what: string) {
  return `We couldn't load ${what}.`;
}
