import { render } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { CATEGORY_ICONS, CategoryIcon } from "@/components/brand/category-icon";

/** Icon keys seeded by backend 002 (SeedCategories migration). */
const SEEDED_KEYS = [
  "car", "truck", "scooter", "home", "bed", "building", "device", "laptop", "camera",
  "tool", "sofa", "sport", "speaker", "party", "music", "boat", "box",
];

describe("CategoryIcon", () => {
  it("maps every seeded icon key", () => {
    for (const key of SEEDED_KEYS) expect(CATEGORY_ICONS[key], key).toBeDefined();
  });

  it("renders a decorative svg", () => {
    const { container } = render(<CategoryIcon iconKey="car" className="size-6" />);
    const svg = container.querySelector("svg");
    expect(svg).not.toBeNull();
    expect(svg?.getAttribute("aria-hidden")).toBe("true");
    expect(svg?.getAttribute("class")).toContain("size-6");
  });

  it("falls back to a generic icon for unknown keys", () => {
    const { container } = render(<CategoryIcon iconKey="spaceship" />);
    expect(container.querySelector("svg")).not.toBeNull();
  });
});
