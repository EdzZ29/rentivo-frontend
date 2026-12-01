import type { BookingStatus } from "@/lib/api/types";
import { cn } from "@/lib/utils";

const STATUS: Record<BookingStatus, { label: string; className: string; text: string }> = {
  REQUESTED: {
    label: "Waiting for owner",
    className: "bg-warning-soft text-warning",
    text: "The owner will confirm your request. We'll email you.",
  },
  CONFIRMED: { label: "Confirmed", className: "bg-success-soft text-success", text: "You're all set. Pay the owner at pick-up." },
  DECLINED: { label: "Declined", className: "bg-red-50 text-red-700", text: "The owner can't take this booking. Try other dates or rentals." },
  CANCELLED: { label: "Cancelled", className: "bg-subtle text-muted", text: "This booking was cancelled." },
  COMPLETED: { label: "Completed", className: "bg-subtle text-muted", text: "Thanks for renting with Rentivo." },
};

export function BookingStatusBadge({ status }: { status: BookingStatus }) {
  return <span className={cn("rounded-full px-2.5 py-1 text-xs font-semibold", STATUS[status].className)}>{STATUS[status].label}</span>;
}

export const bookingStatusText = (status: BookingStatus) => STATUS[status].text;
