import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { Badge } from "../Badge/index.js";
import Component from "./Chip.js";

describe("Chip component", () => {
  it("subscribes only noninteractive, nondismissible roots to host density", () => {
    const { container } = render(
      <>
        <Component value="Static" />
        <Component value="Action" onClick={vi.fn()} />
        <Component value="Dismissible" onDismiss={vi.fn()} />
      </>,
    );
    expect(
      container.querySelectorAll('[data-ds-density-subscriber="static-chip"]'),
    ).toHaveLength(1);
    expect(screen.getByText("Static").closest(".chip")).toHaveAttribute(
      "data-ds-density-subscriber",
      "static-chip",
    );
    expect(screen.getByRole("button", { name: "Action" })).not.toHaveAttribute(
      "data-ds-density-subscriber",
    );
    expect(
      screen.getByText("Dismissible").closest(".chip"),
    ).not.toHaveAttribute("data-ds-density-subscriber");
  });

  it("renders a Badge after the value and before dismiss", () => {
    render(
      <Component
        value="Machines"
        badge={<Badge value={42} />}
        onDismiss={vi.fn()}
      />,
    );
    const chip = screen.getByText("Machines").closest(".ds.chip");
    const value = screen.getByText("Machines");
    const badge = screen.getByText("42");
    const dismiss = screen.getByRole("button", { name: "Dismiss" });

    expect(chip).toContainElement(badge);
    expect(value.compareDocumentPosition(badge)).toBe(
      Node.DOCUMENT_POSITION_FOLLOWING,
    );
    expect(badge.compareDocumentPosition(dismiss)).toBe(
      Node.DOCUMENT_POSITION_FOLLOWING,
    );
    const slot = badge.parentElement;
    expect(slot).toHaveClass("badge-slot");
    expect(slot?.parentElement).toBe(chip);
    expect(slot?.querySelectorAll("a, button")).toHaveLength(0);
  });

  it("supports the noninteractive Badge slot on an interactive Chip", () => {
    const onClick = vi.fn();
    render(
      <Component
        value="Machines"
        badge={<Badge value={7} />}
        onClick={onClick}
        data-testid="chip"
      />,
    );

    const chip = screen.getByTestId("chip");
    expect(chip.tagName).toBe("BUTTON");
    expect(chip).toContainElement(screen.getByText("7"));
    expect(chip).not.toHaveAttribute("badge");
    fireEvent.click(chip);
    expect(onClick).toHaveBeenCalledOnce();
  });

  it("includes a Badge in an interactive Chip's accessible name", () => {
    render(
      <Component
        value="Machines"
        badge={<Badge value={7} />}
        onClick={vi.fn()}
      />,
    );

    expect(
      screen.getByRole("button", { name: "Machines 7" }),
    ).toBeInTheDocument();
  });
});
