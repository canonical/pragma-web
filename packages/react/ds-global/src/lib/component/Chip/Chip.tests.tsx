import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { Badge } from "../Badge/index.js";
import Component from "./Chip.js";

describe("Chip component", () => {
  it("draws only a lone character as a single circle", () => {
    render(
      <>
        <Component value="A" />
        <Component lead="B" />
        <Component value="AB" />
        <Component lead="C" value="D" />
        <Component value="E" onDismiss={vi.fn()} />
        <Component value="F" badge={<Badge value={1} />} />
        <Component value={"e\u0301"} />
      </>,
    );
    const single = (text: string) =>
      screen.getByText(text).closest(".ds.chip")?.classList.contains("single");
    expect(["A", "B", "AB", "C", "E", "F", "e\u0301"].map(single)).toEqual([
      true,
      true,
      false,
      false,
      false,
      false,
      true,
    ]);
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
    const pill = chip?.firstElementChild;
    expect(chip?.children).toHaveLength(1);
    expect(pill).toHaveClass("pill");
    expect(slot).toHaveClass("badge-slot");
    expect(slot?.parentElement).toBe(pill);
    expect(dismiss.parentElement).toBe(pill);
    expect(slot?.querySelectorAll("a, button")).toHaveLength(0);
  });

  it("uses trailing Badge spacing for a direct Badge after the label", () => {
    const badge = <Badge value={42} />;
    const { rerender } = render(
      <Component value="Machines" badge={badge} data-testid="chip" />,
    );
    const pill = () => screen.getByTestId("chip").firstElementChild;
    expect(pill()).toHaveAttribute("data-trailing-badge");

    rerender(<Component badge={badge} data-testid="chip" />);
    expect(pill()).not.toHaveAttribute("data-trailing-badge");

    rerender(
      <Component
        value="Machines"
        badge={badge}
        onDismiss={vi.fn()}
        data-testid="chip"
      />,
    );
    expect(pill()).not.toHaveAttribute("data-trailing-badge");

    rerender(
      <Component
        value="Machines"
        badge={<>{badge} available</>}
        data-testid="chip"
      />,
    );
    expect(pill()).not.toHaveAttribute("data-trailing-badge");
    expect(pill()).toHaveTextContent("42 available");
  });

  it("keeps native props on the root and gives dismiss its own action", () => {
    const rootRef = vi.fn();
    const onClick = vi.fn();
    const onDismiss = vi.fn();
    render(
      <>
        <Component
          value="Open"
          onClick={onClick}
          ref={rootRef}
          title="Open machines"
          className="custom"
          style={{ color: "red" }}
        />
        <Component value="Machines" onDismiss={onDismiss} />
      </>,
    );

    const button = screen.getByRole("button", { name: "Open" });
    expect(rootRef).toHaveBeenCalledWith(button);
    expect(button).toHaveClass("ds chip spacing-control-seat custom");
    expect(button).toHaveAttribute("title", "Open machines");
    expect(button).toHaveStyle({ color: "rgb(255, 0, 0)" });
    fireEvent.click(screen.getByText("Open"));
    fireEvent.click(screen.getByRole("button", { name: "Dismiss" }));
    expect(onClick).toHaveBeenCalledOnce();
    expect(onDismiss).toHaveBeenCalledOnce();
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
