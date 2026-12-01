import type { ListingStatus, OwnerListing } from "@/lib/api/types";
import { formatMoney } from "@/lib/format";
import { cn } from "@/lib/utils";

const STATUS: Record<ListingStatus, { label: string; className: string; text: string }> = {
  DRAFT: { label: "Draft", className: "bg-subtle text-muted", text: "Only you can see it. Submit it when it's ready." },
  PENDING_REVIEW: {
    label: "In review",
    className: "bg-warning-soft text-warning",
    text: "Rentivo is checking it before it goes public. You can still edit it.",
  },
  PUBLISHED: { label: "Live", className: "bg-success-soft text-success", text: "Renters can find and book it." },
  ARCHIVED: { label: "Archived", className: "bg-subtle text-muted", text: "Hidden from renters." },
};

export function ListingStatusBadge({ status }: { status: ListingStatus }) {
  return <span className={cn("rounded-full px-2.5 py-1 text-xs font-semibold", STATUS[status].className)}>{STATUS[status].label}</span>;
}

export const statusText = (status: ListingStatus) => STATUS[status].text;

const UNIT = { hour: "hour", day: "day", week: "week", month: "month" } as const;

/** "₱2,500 / day" — the first price set, from the shortest unit. */
export function headlinePrice(listing: OwnerListing): string | null {
  for (const unit of ["hour", "day", "week", "month"] as const) {
    const price = listing.prices[unit];
    if (price) return `${formatMoney(price)} / ${UNIT[unit]}`;
  }
  return null;
}
