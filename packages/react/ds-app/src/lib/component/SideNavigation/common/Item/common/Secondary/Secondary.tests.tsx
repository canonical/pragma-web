import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import Secondary from "./Secondary.js";

describe("Secondary", () => {
  it("renders a disclosure button with a right chevron", () => {
    const { container } = render(<Secondary>Settings</Secondary>);
    const button = screen.getByRole("button", { name: "Settings" });
    expect(button).toHaveAttribute("aria-expanded", "false");
    expect(button).not.toHaveAttribute("aria-controls");
    expect(
      container.querySelector(".end.caret use[href$='chevron-right']"),
    ).not.toBeNull();
  });

  it("references its pane while open", () => {
    render(
      <Secondary open controls="pane">
        Settings
      </Secondary>,
    );
    const button = screen.getByRole("button", { name: "Settings" });
    expect(button).toHaveAttribute("aria-expanded", "true");
    expect(button).toHaveAttribute("aria-controls", "pane");
  });

  it("calls onToggle when activated", () => {
    const onToggle = vi.fn();
    render(<Secondary onToggle={onToggle}>Settings</Secondary>);
    fireEvent.click(screen.getByRole("button", { name: "Settings" }));
    expect(onToggle).toHaveBeenCalledOnce();
  });

  it("marks the row holding the current page", () => {
    const { container } = render(<Secondary active>Settings</Secondary>);
    expect(container.firstElementChild).toHaveAttribute("data-active", "true");
  });

  it("applies the base and custom class", () => {
    const { container } = render(
      <Secondary className="custom-class">Settings</Secondary>,
    );
    const el = container.firstElementChild;
    expect(el?.className).toContain("ds side-navigation-item");
    expect(el).toHaveAttribute("data-variant", "secondary");
    expect(el?.className).toContain("custom-class");
  });
});
