import { render } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import CanonicalLogo from "./CanonicalLogo.js";

describe("CanonicalLogo", () => {
  it("renders the decorative mark", () => {
    const { container } = render(<CanonicalLogo />);
    const mark = container.querySelector("img.mark");
    expect(mark).not.toBeNull();
    expect(mark?.getAttribute("alt")).toBe("");
  });

  it("applies the base and custom class to the root", () => {
    const { container } = render(<CanonicalLogo className="custom-class" />);
    const root = container.firstElementChild;
    expect(root?.className).toContain("ds canonical-logo");
    expect(root?.className).toContain("custom-class");
  });

  it("passes through additional props", () => {
    const { container } = render(<CanonicalLogo data-testid="logo" />);
    expect(container.querySelector('[data-testid="logo"]')).not.toBeNull();
  });
});
