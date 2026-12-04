import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import ItemSecondary from "./ItemSecondary.js";

describe("ItemSecondary", () => {
  it("renders a disclosure button with a right chevron", () => {
    const { container } = render(<ItemSecondary>Settings</ItemSecondary>);
    const button = screen.getByRole("button", { name: "Settings" });
    expect(button).toHaveAttribute("aria-expanded", "false");
    expect(button).not.toHaveAttribute("aria-controls");
    expect(
      container.querySelector(".end.caret use[href$='chevron-right']"),
    ).not.toBeNull();
  });

  it("references its pane while open", () => {
    render(
      <ItemSecondary open controls="pane">
        Settings
      </ItemSecondary>,
    );
    const button = screen.getByRole("button", { name: "Settings" });
    expect(button).toHaveAttribute("aria-expanded", "true");
    expect(button).toHaveAttribute("aria-controls", "pane");
  });

  it("calls onToggle when activated", () => {
    const onToggle = vi.fn();
    render(<ItemSecondary onToggle={onToggle}>Settings</ItemSecondary>);
    fireEvent.click(screen.getByRole("button", { name: "Settings" }));
    expect(onToggle).toHaveBeenCalledOnce();
  });

  it("marks the row holding the current page", () => {
    const { container } = render(
      <ItemSecondary active>Settings</ItemSecondary>,
    );
    expect(container.firstElementChild).toHaveAttribute("data-active", "true");
  });

  it("applies the base and custom class", () => {
    const { container } = render(
      <ItemSecondary className="custom-class">Settings</ItemSecondary>,
    );
    const el = container.firstElementChild;
    expect(el?.className).toContain("ds side-navigation-item-secondary");
    expect(el?.className).toContain("custom-class");
  });
});
