import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { SearchForm, buildSearchHref, todayIso, validateSearch } from "@/features/landing/search-enhancer";

const push = vi.fn();
vi.mock("next/navigation", () => ({ useRouter: () => ({ push }) }));

const TODAY = "2026-11-27";

describe("todayIso", () => {
  it("formats the local date as YYYY-MM-DD", () => {
    expect(todayIso(new Date(2026, 0, 5, 23, 59))).toBe("2026-01-05");
  });
});

describe("validateSearch", () => {
  it("accepts empty and valid dates", () => {
    expect(validateSearch({}, TODAY)).toBeNull();
    expect(validateSearch({ start: "2026-11-27", end: "2026-11-30" }, TODAY)).toBeNull();
    expect(validateSearch({ start: "2026-12-01" }, TODAY)).toBeNull();
  });

  it("rejects a pick-up date in the past", () => {
    expect(validateSearch({ start: "2026-11-26" }, TODAY)).toMatchObject({ field: "start" });
  });

  it("rejects a return date on or before the pick-up date", () => {
    expect(validateSearch({ start: "2026-12-05", end: "2026-12-05" }, TODAY)).toMatchObject({ field: "end" });
    expect(validateSearch({ start: "2026-12-05", end: "2026-12-01" }, TODAY)).toMatchObject({ field: "end" });
  });
});

describe("buildSearchHref", () => {
  it("omits empty values and trims", () => {
    expect(buildSearchHref({ q: "  van ", category: "", city: "Cebu City", start: "", end: undefined })).toBe(
      "/rentals?q=van&city=Cebu+City",
    );
  });

  it("returns /rentals for an empty search", () => {
    expect(buildSearchHref({})).toBe("/rentals");
  });

  it("keeps the documented parameter order", () => {
    expect(
      buildSearchHref({ end: "2026-12-03", start: "2026-12-01", city: "Cebu City", category: "cars-and-vehicles", q: "van" }),
    ).toBe("/rentals?q=van&category=cars-and-vehicles&city=Cebu+City&start=2026-12-01&end=2026-12-03");
  });
});

describe("SearchForm", () => {
  beforeEach(() => {
    push.mockReset();
    vi.useFakeTimers({ toFake: ["Date"] });
    vi.setSystemTime(new Date(2026, 10, 27, 10, 0));
  });

  const category = (
    <select name="category" aria-label="Category" defaultValue="">
      <option value="">All categories</option>
      <option value="cars-and-vehicles">Cars and Vehicles</option>
    </select>
  );

  it("is a GET form to /rentals with labelled fields", () => {
    render(<SearchForm categoryField={category} />);
    const form = screen.getByRole("search", { name: "Search rentals" });
    expect(form.getAttribute("action")).toBe("/rentals");
    expect(form.getAttribute("method")).toBe("get");
    for (const label of ["What do you need?", "Location", "Pick-up", "Return"]) {
      expect(screen.getByLabelText(label)).toBeInTheDocument();
    }
    expect(screen.getByLabelText("What do you need?")).toHaveAttribute("maxlength", "100");
    expect(screen.getByLabelText("Location")).toHaveAttribute("maxlength", "80");
  });

  it("navigates with only the filled values", async () => {
    const user = userEvent.setup();
    render(<SearchForm categoryField={category} />);
    await user.type(screen.getByLabelText("What do you need?"), "van");
    await user.selectOptions(screen.getByLabelText("Category"), "cars-and-vehicles");
    await user.type(screen.getByLabelText("Location"), "Cebu City");
    await user.click(screen.getByRole("button", { name: "Search" }));
    expect(push).toHaveBeenCalledWith("/rentals?q=van&category=cars-and-vehicles&city=Cebu+City");
  });

  it("shows an inline error linked to the return field and does not navigate", async () => {
    const user = userEvent.setup();
    render(<SearchForm />);
    await user.type(screen.getByLabelText("Pick-up"), "2026-12-05");
    await user.type(screen.getByLabelText("Return"), "2026-12-01");
    await user.click(screen.getByRole("button", { name: "Search" }));
    expect(push).not.toHaveBeenCalled();
    const end = screen.getByLabelText("Return");
    expect(end).toHaveAttribute("aria-invalid", "true");
    const describedBy = end.getAttribute("aria-describedby");
    expect(describedBy).toBeTruthy();
    expect(document.getElementById(describedBy!)).toHaveTextContent("Return date must be after the pick-up date.");
    expect(end).toHaveFocus();
  });

  it("rejects a past pick-up date", async () => {
    const user = userEvent.setup();
    render(<SearchForm />);
    await user.type(screen.getByLabelText("Pick-up"), "2026-11-20");
    await user.click(screen.getByRole("button", { name: "Search" }));
    expect(push).not.toHaveBeenCalled();
    expect(screen.getByText("Pick-up date can't be in the past.")).toBeInTheDocument();
  });

  it("submits an empty form to /rentals", async () => {
    const user = userEvent.setup();
    render(<SearchForm />);
    await user.click(screen.getByRole("button", { name: "Search" }));
    expect(push).toHaveBeenCalledWith("/rentals");
  });
});
