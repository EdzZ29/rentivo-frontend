import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { ProviderCard } from "@/components/marketplace/provider-card";
import { providerFixture } from "./fixtures";

describe("ProviderCard", () => {
  it("shows initials when there is no avatar", () => {
    render(<ProviderCard provider={providerFixture()} />);
    expect(screen.getByRole("article")).toHaveTextContent("CW");
  });

  it("shows the verified mark, type, rental count and rating", () => {
    render(<ProviderCard provider={providerFixture()} />);
    const card = screen.getByRole("article");
    expect(screen.getByText("Verified")).toBeInTheDocument();
    expect(card).toHaveTextContent("Business · 12 rentals");
    expect(card).toHaveTextContent("4.8 (56)");
  });

  it("uses the singular for one rental and Individual type", () => {
    render(<ProviderCard provider={providerFixture({ listingCount: 1, type: "INDIVIDUAL" })} />);
    expect(screen.getByRole("article")).toHaveTextContent("Individual · 1 rental");
  });

  it("links to the public provider profile", () => {
    render(<ProviderCard provider={providerFixture()} />);
    expect(screen.getByRole("link", { name: "Cebu Wheels Rental" })).toHaveAttribute(
      "href",
      "/providers/cebu-wheels-rental",
    );
  });
});
