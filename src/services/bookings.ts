import "server-only";

import { apiRequest } from "@/lib/api/client";
import { isApiError, type ApiError } from "@/lib/api/errors";
import type { Booking, BookingPeriod, BookingQuote, DataList } from "@/lib/api/types";
import { accessToken } from "@/services/owner";

/**
 * Price and availability of a period (`quoteBooking`). Never cached: availability changes as
 * others book. A period the API refuses (past, too short, …) comes back as `{ problem }`.
 */
export async function quoteBooking(period: BookingPeriod): Promise<{ quote: BookingQuote } | { problem: ApiError }> {
  try {
    return { quote: await apiRequest<BookingQuote>("bookings/quote", { method: "POST", body: period, quietClientErrors: true }) };
  } catch (error) {
    if (isApiError(error) && (error.status === 422 || error.status === 404)) return { problem: error };
    throw error;
  }
}

/** The signed-in renter's bookings (`listMyBookings`), newest first. Empty when signed out. */
export async function getMyBookings(): Promise<Booking[]> {
  const token = await accessToken();
  if (!token) return [];
  return (await apiRequest<DataList<Booking>>("bookings/me", { accessToken: token })).data;
}

/** One of the renter's bookings (`getMyBooking`); null when it isn't theirs. */
export async function getMyBooking(reference: string): Promise<Booking | null> {
  const token = await accessToken();
  if (!token) return null;
  try {
    return await apiRequest<Booking>(`bookings/me/${encodeURIComponent(reference)}`, { accessToken: token, quietClientErrors: true });
  } catch (error) {
    if (isApiError(error) && error.status === 404) return null;
    throw error;
  }
}
