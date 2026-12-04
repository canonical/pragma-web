import { render, screen, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import type { NavRoot } from "../../types.js";
import SecondaryNavigation from "./SecondaryNavigation.js";

const root: NavRoot = {
  key: "settings",
  items: [
    {
      key: "general",
      label: "General",
      items: [{ url: "/settings/security", label: "Security" }],
    },
  ],
};

describe("SecondaryNavigation", () => {
  it("renders the title as the header's heading", () => {
    render(<SecondaryNavigation title="Settings" root={root} />);
    const heading = screen.getByRole("heading", { level: 2, name: "Settings" });
    expect(heading.closest("header")).toHaveClass("side-navigation-header");
  });

  it("names its navigation landmark after the title", () => {
    render(<SecondaryNavigation title="Settings" root={root} />);
    const nav = screen.getByRole("navigation", { name: "Settings" });
    expect(within(nav).getByText("General")).toBeInTheDocument();
    expect(within(nav).getByRole("link", { name: "Security" })).toHaveAttribute(
      "href",
      "/settings/security",
    );
  });

  it("has no footer", () => {
    const { container } = render(
      <SecondaryNavigation title="Settings" root={root} />,
    );
    expect(container.querySelector("footer")).toBeNull();
  });

  it("applies the base and custom class and passes through props", () => {
    const { container } = render(
      <SecondaryNavigation
        title="Settings"
        root={root}
        className="custom-class"
        id="pane"
      />,
    );
    const el = container.firstElementChild;
    expect(el?.className).toContain("ds side-navigation-secondary");
    expect(el?.className).toContain("custom-class");
    expect(el).toHaveAttribute("id", "pane");
  });
});
