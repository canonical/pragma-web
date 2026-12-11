import { render } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import PrimaryNavigation from "./PrimaryNavigation.js";

describe("PrimaryNavigation", () => {
  it("renders its regions in order", () => {
    const { container } = render(
      <PrimaryNavigation>
        <header />
        <footer />
      </PrimaryNavigation>,
    );
    const pane = container.firstElementChild;
    expect(pane?.firstElementChild?.tagName).toBe("HEADER");
    expect(pane?.lastElementChild?.tagName).toBe("FOOTER");
  });

  it("carries the rail state, expanded by default", () => {
    const { container, rerender } = render(<PrimaryNavigation />);
    expect(container.firstElementChild).toHaveAttribute(
      "data-expanded",
      "true",
    );
    rerender(<PrimaryNavigation expanded={false} />);
    expect(container.firstElementChild).toHaveAttribute(
      "data-expanded",
      "false",
    );
  });

  it("applies the base and custom class", () => {
    const { container } = render(
      <PrimaryNavigation className="custom-class" />,
    );
    const el = container.firstElementChild;
    expect(el?.className).toContain("ds side-navigation-primary");
    expect(el?.className).toContain("custom-class");
  });
});
