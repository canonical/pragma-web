import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { fireEvent, render, screen } from "@testing-library/react";
import type { CSSProperties } from "react";
import { describe, expect, it, vi } from "vitest";
import { Badge } from "../Badge/index.js";
import Component from "./Chip.js";

const chipStyles = readFileSync(
  join(dirname(fileURLToPath(import.meta.url)), "styles.css"),
  "utf8",
);

describe("Chip component", () => {
  it("binds a static Chip to its own cell's dense inset, past an outer cell's product root", () => {
    // jsdom parses no layered stylesheet, so the cell rules are read from the
    // shipped source and applied on their own. The fixture sets the dense and
    // default insets to sentinels, so each Chip's seat padding names its source.
    const start = chipStyles.indexOf("/* Every table cell provides density");
    expect(start).toBeGreaterThan(-1);
    const style = document.createElement("style");
    style.textContent = chipStyles.slice(start, chipStyles.lastIndexOf("}"));
    document.head.append(style);
    render(
      <div
        style={
          {
            "--ds-spacing-control-inset-dense": "7px",
            "--ds-control-padding-block": "5px",
          } as CSSProperties
        }
      >
        <table>
          <tbody>
            <tr>
              <td>
                <Component value="Outer" />
                <div className="docs">
                  <Component value="Root" />
                  <table>
                    <tbody>
                      <tr>
                        <td>
                          <Component value="Nested" />
                        </td>
                      </tr>
                    </tbody>
                  </table>
                </div>
                <table>
                  <tbody>
                    <tr>
                      <td className="docs">
                        <Component value="Same" />
                      </td>
                    </tr>
                  </tbody>
                </table>
              </td>
            </tr>
          </tbody>
        </table>
      </div>,
    );
    const seat = (value: string) =>
      getComputedStyle(
        screen.getByText(value).closest(".chip") as Element,
      ).getPropertyValue("--ds-control-seat-padding-block");
    const seats = ["Outer", "Root", "Nested", "Same"].map(seat);
    style.remove();

    expect(seats).toEqual(["0px", "5px", "0px", "0px"]);
  });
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
