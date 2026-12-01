import { Suspense } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { CalendarClock } from "lucide-react";
import { AuthCard, AuthFormFallback } from "@/features/auth/auth-card";
import { getCurrentUser } from "@/lib/auth/session";

export const metadata: Metadata = {
  title: "My bookings",
  robots: { index: false, follow: false },
};

/**
 * My bookings: signed-in only. Bookings aren't available yet (no bookings API), so this says so
 * plainly instead of showing an empty or made-up list.
 */
async function BookingsContent() {
  const user = await getCurrentUser();
  if (!user) redirect("/login?next=/bookings");

  return (
    <div className="flex flex-col items-center text-center">
      <span className="flex size-12 items-center justify-center rounded-full bg-primary-soft text-primary">
        <CalendarClock aria-hidden="true" className="size-6" />
      </span>
      <p className="mt-4 text-sm text-ink">
        Booking is coming soon. Once you can book a rental, your upcoming and past bookings will show up here.
      </p>
      <Link
        href="/rentals"
        className="mt-6 inline-flex h-11 items-center justify-center rounded-lg bg-navy px-5 text-sm font-semibold text-white transition-colors hover:bg-primary"
      >
        Browse rentals
      </Link>
    </div>
  );
}

export default function BookingsPage() {
  return (
    <AuthCard title="My bookings" description="Your rental bookings in one place.">
      <Suspense fallback={<AuthFormFallback fields={1} />}>
        <BookingsContent />
      </Suspense>
    </AuthCard>
  );
}
