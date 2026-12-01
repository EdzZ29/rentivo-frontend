"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { apiRequest } from "@/lib/api/client";
import { isApiError } from "@/lib/api/errors";
import type { Booking, CreateBookingRequest } from "@/lib/api/types";
import { AUTH_ROUTES } from "@/features/auth/roles";
import { accessToken } from "@/services/owner";

export interface BookingSubmitState {
  error?: string;
  fieldErrors?: Record<string, string>;
  /** The dates can't be booked any more: offer to change them. */
  datesProblem?: boolean;
}

/** Sends the booking request; on success goes to the booking's page. */
export async function createBookingAction(input: CreateBookingRequest, returnTo: string): Promise<BookingSubmitState> {
  const token = await accessToken();
  if (!token) redirect(`${AUTH_ROUTES.renter.login}?next=${encodeURIComponent(returnTo)}`);

  let booking: Booking;
  try {
    booking = await apiRequest<Booking>("bookings", { method: "POST", accessToken: token, quietClientErrors: true, body: input });
  } catch (error) {
    if (!isApiError(error)) return { error: "Something went wrong on our side. Please try again in a moment." };
    if (error.status === 401) redirect(`${AUTH_ROUTES.renter.login}?next=${encodeURIComponent(returnTo)}`);
    if (error.code === "LISTING_NOT_AVAILABLE") {
      return { error: "Someone else just booked some of these dates. Choose other dates.", datesProblem: true };
    }
    if (error.code === "OWN_LISTING") return { error: "You can't book your own listing." };
    if (error.code === "VALIDATION_ERROR") {
      const fieldErrors: Record<string, string> = {};
      for (const item of error.fieldErrors) fieldErrors[item.field] ??= item.message;
      const datesProblem = ["start", "end", "listing"].some((field) => field in fieldErrors);
      return {
        error: datesProblem ? (fieldErrors.start ?? fieldErrors.end ?? fieldErrors.listing) : "Please check the highlighted fields.",
        fieldErrors,
        datesProblem,
      };
    }
    return { error: error.detail ?? "Something went wrong. Please try again." };
  }
  revalidatePath("/bookings");
  redirect(`/bookings/${booking.reference}?new=1`);
}
