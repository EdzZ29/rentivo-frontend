import { checkAnswers, checkContact, isRequired, joinLocal, manilaIso, sectionsOf } from "@/features/booking/booking-model";
import type { BookingField } from "@/lib/api/types";

const field = (overrides: Partial<BookingField> & Pick<BookingField, "key" | "type">): BookingField => ({
  section: "Details",
  label: overrides.key,
  required: false,
  requiredWhen: null,
  options: [],
  min: null,
  max: null,
  placeholder: null,
  help: null,
  ...overrides,
});

const handover = field({
  key: "handover",
  label: "How you get it",
  type: "SELECT",
  required: true,
  section: "Pick-up or delivery",
  options: [
    { value: "pickup", label: "Pick up" },
    { value: "delivery", label: "Delivery" },
  ],
});
const address = field({ key: "deliveryAddress", label: "Delivery address", type: "TEXT", requiredWhen: { key: "handover", value: "delivery" }, section: "Pick-up or delivery" });
const age = field({ key: "driverAge", label: "Driver age", type: "NUMBER", required: true, min: 18, max: 99, section: "Driver details" });
const arrival = field({ key: "arrivalTime", label: "Arrival", type: "TIME" });
const setup = field({ key: "setupNeeded", label: "Set-up", type: "BOOLEAN" });

describe("manilaIso / joinLocal", () => {
  it("builds Philippine-time ISO strings", () => {
    expect(manilaIso(joinLocal("2026-12-03", "10:00"))).toBe("2026-12-03T10:00:00+08:00");
    expect(manilaIso("2026-12-03")).toBeNull();
    expect(joinLocal("", "10:00")).toBe("");
  });
});

describe("sectionsOf", () => {
  it("groups fields by section in order", () => {
    expect(sectionsOf([age, handover, address]).map((section) => [section.title, section.fields.length])).toEqual([
      ["Driver details", 1],
      ["Pick-up or delivery", 2],
    ]);
  });
});

describe("checkAnswers", () => {
  it("types the answers for the API", () => {
    expect(checkAnswers([age, arrival, setup, handover], { driverAge: " 30 ", arrivalTime: "14:30", setupNeeded: true, handover: "pickup" })).toEqual({
      details: { driverAge: 30, arrivalTime: "14:30", setupNeeded: true, handover: "pickup" },
      errors: {},
    });
  });

  it("asks for conditional fields only when they apply", () => {
    expect(isRequired(address, { handover: "pickup" })).toBe(false);
    expect(checkAnswers([handover, address], { handover: "delivery" }).errors).toEqual({ "details.deliveryAddress": "Enter delivery address." });
  });

  it("checks bounds, whole numbers and times", () => {
    expect(checkAnswers([age, arrival], { driverAge: "17", arrivalTime: "7pm" }).errors).toEqual({
      "details.driverAge": "Enter 18 to 99.",
      "details.arrivalTime": "Enter a time such as 14:30.",
    });
    expect(checkAnswers([age], { driverAge: "30.5" }).errors).toEqual({ "details.driverAge": "Enter a whole number." });
  });
});

describe("checkContact", () => {
  it("joins the country code and drops a leading 0", () => {
    expect(checkContact({ fullName: " Juan ", dialCode: "+63", mobile: "0917 123 4567", email: "Juan@Example.com " })).toEqual({
      contact: { fullName: "Juan", phone: "+63 917 123 4567", email: "juan@example.com" },
      errors: {},
    });
  });

  it("flags missing or invalid contact details", () => {
    expect(Object.keys(checkContact({ fullName: "", dialCode: "+63", mobile: "abc", email: "nope" }).errors)).toEqual([
      "contact.fullName",
      "contact.phone",
      "contact.email",
    ]);
  });
});
