import type { BookingMode } from "@/features/browse/booking-modes";

export interface Requirement {
  icon: "id" | "license" | "business" | "voucher" | "deposit" | "boat";
  title: string;
  lines: string[];
}

/**
 * What renters bring when they collect the rental, per kind of rental (the booking modes). The
 * deposit line is added from the listing's own deposit.
 */
const BY_MODE: Record<BookingMode["id"], Requirement[]> = {
  vehicle: [
    { icon: "id", title: "ID requirements", lines: ["A valid government-issued ID or passport of the main driver."] },
    {
      icon: "license",
      title: "Driver’s license requirements",
      lines: [
        "Original driver’s license of every driver, valid for the whole rental.",
        "Foreign licenses not in English need an International Driving Permit.",
      ],
    },
  ],
  boat: [
    { icon: "id", title: "ID requirements", lines: ["A valid government-issued ID or passport of the person booking."] },
    {
      icon: "boat",
      title: "Operating the boat",
      lines: ["If you operate it yourself, bring your boat operator’s license. Otherwise the owner’s operator goes with you."],
    },
  ],
  stay: [
    { icon: "id", title: "ID requirements", lines: ["A valid ID for each adult guest at check-in."] },
  ],
  lease: [
    { icon: "id", title: "ID requirements", lines: ["A valid government-issued ID of the person signing."] },
    {
      icon: "business",
      title: "Business documents",
      lines: ["For a business: its DTI or SEC registration. The owner may ask for a lease contract before move-in."],
    },
  ],
  event: [
    { icon: "id", title: "ID requirements", lines: ["A valid government-issued ID of the person booking."] },
  ],
  gear: [
    { icon: "id", title: "ID requirements", lines: ["A valid government-issued ID of the person booking, shown at pick-up or delivery."] },
  ],
};

const VOUCHER: Requirement = {
  icon: "voucher",
  title: "Booking voucher",
  lines: ["Sent by Rentivo by email once the owner confirms your booking."],
};

export function requirementsFor(mode: BookingMode["id"], deposit: string | null): Requirement[] {
  return [
    ...BY_MODE[mode],
    ...(deposit
      ? [
          {
            icon: "deposit" as const,
            title: "Security deposit",
            lines: [`A refundable deposit of ${deposit}, paid to the owner at pick-up and returned when the rental ends without damage.`],
          },
        ]
      : []),
    VOUCHER,
  ];
}
