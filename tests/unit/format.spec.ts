import { describe, expect, it } from "vitest";
import { formatCount, formatMoney, formatPrice, formatRating, initials, unitLabel } from "@/lib/format";

describe("formatMoney", () => {
  it("drops .00 for whole pesos", () => {
    expect(formatMoney({ amount: "1800.00", currency: "PHP" })).toBe("₱1,800");
    expect(formatMoney({ amount: "38000.00", currency: "PHP" })).toBe("₱38,000");
  });

  it("keeps centavos", () => {
    expect(formatMoney({ amount: "1250.50", currency: "PHP" })).toBe("₱1,250.50");
    expect(formatMoney({ amount: "0.05", currency: "PHP" })).toBe("₱0.05");
  });

  it("formats very large amounts without floating-point drift", () => {
    expect(formatMoney({ amount: "123456789012.34", currency: "PHP" })).toBe("₱123,456,789,012.34");
  });
});

describe("unitLabel / formatPrice", () => {
  it.each([
    ["HOUR", "hour"],
    ["DAY", "day"],
    ["WEEK", "week"],
    ["MONTH", "month"],
  ] as const)("%s → %s", (unit, label) => {
    expect(unitLabel(unit)).toBe(label);
  });

  it("combines money and unit", () => {
    expect(formatPrice({ unit: "MONTH", price: { amount: "6500.00", currency: "PHP" } })).toBe("₱6,500 / month");
  });
});

describe("formatCount", () => {
  it("groups thousands", () => {
    expect(formatCount(0)).toBe("0");
    expect(formatCount(1234)).toBe("1,234");
  });
});

describe("formatRating", () => {
  it("shows one decimal", () => {
    expect(formatRating(4.7)).toBe("4.7");
    expect(formatRating(5)).toBe("5.0");
  });
});

describe("initials", () => {
  it("takes the first letters of the first two words", () => {
    expect(initials("Cebu Wheels Rental")).toBe("CW");
    expect(initials("maria")).toBe("M");
    expect(initials("  ")).toBe("?");
  });
});
