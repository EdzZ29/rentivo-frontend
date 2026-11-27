import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { ListingCard } from "@/components/marketplace/listing-card";
import { listingFixture } from "./fixtures";

describe("ListingCard", () => {
  it("renders the contract fields as specified", () => {
    render(<ListingCard listing={listingFixture()} />);
    expect(screen.getByRole("img", { name: "Silver Toyota Vios" })).toBeInTheDocument();
    expect(screen.getByText("Rated 4.7 out of 5 from 109 reviews")).toBeInTheDocument();
    const card = screen.getByRole("article");
    expect(card).toHaveTextContent("4.7 (109)");
    expect(card).toHaveTextContent("Sedan · Automatic · 5 seats");
    expect(card).toHaveTextContent("Banilad, Cebu City");
    expect(card).toHaveTextContent("₱1,800 / day");
  });

  it("shows Featured and Last unit badges but not Available now", () => {
    render(<ListingCard listing={listingFixture()} />);
    expect(screen.getByText("Featured")).toBeInTheDocument();
    expect(screen.getByText("Last unit")).toBeInTheDocument();
    expect(screen.queryByText(/available now/i)).toBeNull();
  });

  it("shows New when there are no reviews", () => {
    render(<ListingCard listing={listingFixture({ reviewCount: 0, rating: 0 })} />);
    expect(screen.getByRole("article")).toHaveTextContent("New");
    expect(screen.queryByText(/rated/i)).toBeNull();
  });

  it("links to the detail page by slug with the title as the accessible name", () => {
    render(<ListingCard listing={listingFixture()} />);
    const link = screen.getByRole("link", { name: "Toyota Vios 2023" });
    expect(link).toHaveAttribute("href", "/rentals/toyota-vios-2023-a1b2c3");
  });

  it("truncates long titles visually but keeps the full accessible name", () => {
    const title = "Spacious 3-bedroom townhouse with garage, garden and fast fibre internet near IT Park";
    render(<ListingCard listing={listingFixture({ title })} />);
    const heading = screen.getByRole("heading", { level: 3 });
    expect(heading.className).toContain("truncate");
    expect(screen.getByRole("link", { name: title })).toBeInTheDocument();
  });

  it("formats monthly prices with centavos", () => {
    render(<ListingCard listing={listingFixture({ price: { unit: "MONTH", price: { amount: "38000.50", currency: "PHP" } } })} />);
    expect(screen.getByRole("article")).toHaveTextContent("₱38,000.50 / month");
  });

  it("replaces a failed image with a same-size placeholder keeping the text alternative", () => {
    render(<ListingCard listing={listingFixture()} />);
    fireEvent.error(screen.getByRole("img", { name: "Silver Toyota Vios" }));
    const placeholder = screen.getByRole("img", { name: "Silver Toyota Vios" });
    expect(placeholder.tagName).toBe("DIV");
    expect(placeholder.className).toContain("absolute inset-0");
  });
});
