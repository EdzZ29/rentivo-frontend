import type { ReactNode } from "react";
import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";

/** Centered card used by the login and sign-up pages. */
export function AuthCard({
  title,
  description,
  children,
  wide = false,
}: {
  title: string;
  description: string;
  children: ReactNode;
  wide?: boolean;
}) {
  return (
    <section className="bg-canvas px-4 py-10 sm:py-16">
      <div
        className={cn(
          "mx-auto w-full rounded-[var(--radius-card)] border border-line bg-surface p-6 shadow-[var(--shadow-pop)] sm:p-8",
          wide ? "max-w-xl" : "max-w-md",
        )}
      >
        <h1 className="text-2xl font-bold tracking-tight text-navy sm:text-3xl">{title}</h1>
        <p className="mt-1.5 text-sm text-muted">{description}</p>
        <div className="mt-6">{children}</div>
      </div>
    </section>
  );
}

/** Placeholder while the form's search params and session are read. */
export function AuthFormFallback({ fields = 2 }: { fields?: number }) {
  return (
    <div aria-hidden="true" className="flex flex-col gap-5">
      <Skeleton className="h-12 w-full rounded-lg" />
      {Array.from({ length: fields }, (_, index) => (
        <div key={index}>
          <Skeleton className="mb-1.5 h-4 w-20" />
          <Skeleton className="h-11 w-full rounded-lg" />
        </div>
      ))}
      <Skeleton className="h-11 w-full rounded-lg" />
    </div>
  );
}
