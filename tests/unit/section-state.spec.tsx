import { render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { SectionLoading, SectionState, loadErrorTitle } from "@/components/marketplace/section-state";
import { SectionHeader } from "@/components/marketplace/section-header";

const refresh = vi.fn();
vi.mock("next/navigation", () => ({ useRouter: () => ({ refresh }) }));

describe("SectionState", () => {
  it("announces errors and offers Try again", () => {
    render(<SectionState kind="error" title={loadErrorTitle("featured rentals")} />);
    const alert = screen.getByRole("alert");
    expect(alert).toHaveTextContent("We couldn't load featured rentals.");
    const retry = screen.getByRole("button", { name: /try again/i });
    retry.click();
    expect(refresh).toHaveBeenCalledOnce();
  });

  it("renders the retry as a link that reloads without JavaScript", () => {
    render(<SectionState kind="error" title="x" />);
    expect(screen.getByRole("button", { name: /try again/i }).getAttribute("href")).toBe("");
  });

  it("renders an empty note as a status without a retry", () => {
    render(<SectionState kind="empty" title="New rentals are on the way" />);
    expect(screen.getByRole("status")).toHaveTextContent("New rentals are on the way");
    expect(screen.queryByRole("button")).toBeNull();
  });
});

describe("SectionLoading", () => {
  it("marks the region busy and announces what is loading", () => {
    const { container } = render(
      <SectionLoading label="featured rentals">
        <div>skeleton</div>
      </SectionLoading>,
    );
    expect(container.firstElementChild?.getAttribute("aria-busy")).toBe("true");
    expect(screen.getByRole("status")).toHaveTextContent("Loading featured rentals…");
  });
});

describe("SectionHeader", () => {
  it("renders a level-2 heading with the given id and a See all link", () => {
    render(<SectionHeader id="featured-title" title="Featured rentals" href="/rentals" />);
    const heading = screen.getByRole("heading", { level: 2, name: "Featured rentals" });
    expect(heading.id).toBe("featured-title");
    expect(screen.getByRole("link", { name: /see all/i }).getAttribute("href")).toBe("/rentals");
  });
});
