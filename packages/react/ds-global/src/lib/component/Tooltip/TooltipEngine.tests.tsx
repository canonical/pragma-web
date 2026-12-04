import {
  act,
  fireEvent,
  render,
  screen,
  waitFor,
} from "@testing-library/react";
import type { CSSProperties } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { WindowFitmentSide } from "../../hooks/index.js";
import { TooltipEngine, type WithTooltipOptions } from "./index.js";

const EXPLICIT_DIRECTIONS: readonly WindowFitmentSide[] = ["block-end"];

describe("TooltipEngine", () => {
  const Target = ({ state }: { state: string }) => (
    <button type="button">{`Target (${state})`}</button>
  );

  it("renders the message as a live prop — reactive to rerender", async () => {
    const { rerender } = render(
      <TooltipEngine Message="Collapse">
        <Target state="expanded" />
      </TooltipEngine>,
    );
    fireEvent.pointerEnter(screen.getByRole("button"));
    expect(await screen.findByText("Collapse")).toBeInTheDocument();

    rerender(
      <TooltipEngine Message="Expand">
        <Target state="collapsed" />
      </TooltipEngine>,
    );
    fireEvent.pointerEnter(screen.getByRole("button"));
    expect(await screen.findByText("Expand")).toBeInTheDocument();
  });

  it("keeps the same target element identity across rerenders", () => {
    const { rerender } = render(
      <TooltipEngine Message="Collapse">
        <Target state="expanded" />
      </TooltipEngine>,
    );
    const targetBefore = document.querySelector(
      ".ds.tooltip-area > .target",
    ) as HTMLElement;
    rerender(
      <TooltipEngine Message="Expand">
        <Target state="collapsed" />
      </TooltipEngine>,
    );
    const targetAfter = document.querySelector(
      ".ds.tooltip-area > .target",
    ) as HTMLElement;
    // One stable element across prop changes — switching between two
    // withTooltip-wrapped types would remount the target.
    expect(targetAfter).toBe(targetBefore);
  });

  it("resolves placement and reveals role='tooltip' on hover and focus when preferredDirections is explicit", async () => {
    render(
      <TooltipEngine
        Message="Positioned tooltip"
        preferredDirections={EXPLICIT_DIRECTIONS}
      >
        <Target state="idle" />
      </TooltipEngine>,
    );

    const button = screen.getByRole("button");
    expect(screen.queryByRole("tooltip")).not.toBeInTheDocument();

    fireEvent.pointerEnter(button);
    const tooltipOnHover = await screen.findByRole("tooltip");
    expect(tooltipOnHover).toBeVisible();
    expect(tooltipOnHover).toHaveAttribute("aria-hidden", "false");
    expect(tooltipOnHover).toHaveClass("bottom");

    fireEvent.pointerLeave(button);
    await waitFor(() =>
      expect(screen.queryByRole("tooltip")).not.toBeInTheDocument(),
    );

    fireEvent.focus(button);
    const tooltipOnFocus = await screen.findByRole("tooltip");
    expect(tooltipOnFocus).toBeVisible();
    expect(tooltipOnFocus).toHaveClass("bottom");
  });

  it("resolves placement and reveals role='tooltip' when controlled open with explicit preferredDirections", async () => {
    render(
      <TooltipEngine
        open
        Message="Always open"
        preferredDirections={EXPLICIT_DIRECTIONS}
      >
        <Target state="pinned" />
      </TooltipEngine>,
    );

    const tooltip = await screen.findByRole("tooltip");
    expect(tooltip).toBeVisible();
    expect(tooltip).toHaveAttribute("aria-hidden", "false");
    expect(tooltip).toHaveClass("bottom");
  });

  describe("max width", () => {
    const renderOpen = (props: WithTooltipOptions = {}) =>
      render(
        <TooltipEngine open Message="Wrapped" {...props}>
          <Target state="sized" />
        </TooltipEngine>,
      );

    const token = async () =>
      (await screen.findByRole("tooltip")).style.getPropertyValue(
        "--tooltip-max-width",
      );

    it("always sets max-width from the --tooltip-max-width token", async () => {
      renderOpen();
      const tooltip = await screen.findByRole("tooltip");
      expect(tooltip.style.maxWidth).toBe("var(--tooltip-max-width)");
      expect(tooltip.style.getPropertyValue("--tooltip-max-width")).toBe("");
    });

    it("applies the maxWidth option through the token", async () => {
      renderOpen({ maxWidth: "200px" });
      expect(await token()).toBe("200px");
    });

    it("applies a maxWidth set in messageElementStyle through the token", async () => {
      renderOpen({ messageElementStyle: { maxWidth: 150 } });
      expect(await token()).toBe("150px");
    });

    it("keeps a --tooltip-max-width set in messageElementStyle", async () => {
      renderOpen({
        messageElementStyle: {
          "--tooltip-max-width": "300px",
        } as CSSProperties,
      });
      expect(await token()).toBe("300px");
    });

    it("prefers the maxWidth option over messageElementStyle", async () => {
      renderOpen({
        maxWidth: "200px",
        messageElementStyle: { maxWidth: "150px" },
      });
      expect(await token()).toBe("200px");
    });
  });

  describe("open and close behaviour", () => {
    beforeEach(() => {
      vi.useFakeTimers();
    });

    afterEach(() => {
      vi.useRealTimers();
    });

    const advance = (ms: number) =>
      act(() => {
        vi.advanceTimersByTime(ms);
      });

    const tooltipFor = (message: string) =>
      screen.getByText(message).closest(".ds.tooltip") as HTMLElement;

    it("opens 400ms after hover and closes 400ms after the pointer leaves", () => {
      render(
        <TooltipEngine Message="Delayed">
          <Target state="idle" />
        </TooltipEngine>,
      );
      const button = screen.getByRole("button");

      fireEvent.pointerEnter(button);
      advance(399);
      expect(tooltipFor("Delayed")).toHaveAttribute("aria-hidden", "true");
      advance(1);
      expect(tooltipFor("Delayed")).toHaveAttribute("aria-hidden", "false");

      fireEvent.pointerLeave(button);
      advance(399);
      expect(tooltipFor("Delayed")).toHaveAttribute("aria-hidden", "false");
      advance(1);
      expect(tooltipFor("Delayed")).toHaveAttribute("aria-hidden", "true");
    });

    it("cancels opening when the pointer leaves before the delay elapses", () => {
      render(
        <TooltipEngine Message="Cancelled">
          <Target state="idle" />
        </TooltipEngine>,
      );
      const button = screen.getByRole("button");

      fireEvent.pointerEnter(button);
      advance(200);
      fireEvent.pointerLeave(button);
      advance(1000);
      expect(tooltipFor("Cancelled")).toHaveAttribute("aria-hidden", "true");
    });

    it("stays open while the pointer is on the tooltip, and closes when it leaves", () => {
      render(
        <TooltipEngine Message="Hoverable">
          <Target state="idle" />
        </TooltipEngine>,
      );
      const button = screen.getByRole("button");

      fireEvent.pointerEnter(button);
      advance(400);
      fireEvent.pointerLeave(button);
      fireEvent.pointerEnter(tooltipFor("Hoverable"));
      advance(1000);
      expect(tooltipFor("Hoverable")).toHaveAttribute("aria-hidden", "false");

      fireEvent.pointerLeave(tooltipFor("Hoverable"));
      advance(400);
      expect(tooltipFor("Hoverable")).toHaveAttribute("aria-hidden", "true");
    });

    it("opens on focus after the delay and closes on Escape without moving focus", () => {
      render(
        <TooltipEngine Message="Focused">
          <Target state="idle" />
        </TooltipEngine>,
      );
      const button = screen.getByRole("button");

      act(() => button.focus());
      advance(400);
      expect(tooltipFor("Focused")).toHaveAttribute("aria-hidden", "false");

      fireEvent.keyDown(document, { key: "Escape" });
      expect(tooltipFor("Focused")).toHaveAttribute("aria-hidden", "true");
      expect(button).toHaveFocus();
    });

    it("keeps one tooltip open, and opens the next one at once", () => {
      render(
        <>
          <TooltipEngine Message="First">
            <button type="button">First trigger</button>
          </TooltipEngine>
          <TooltipEngine Message="Second">
            <button type="button">Second trigger</button>
          </TooltipEngine>
        </>,
      );
      const first = screen.getByRole("button", { name: "First trigger" });
      const second = screen.getByRole("button", { name: "Second trigger" });

      fireEvent.pointerEnter(first);
      advance(400);
      fireEvent.pointerLeave(first);
      fireEvent.pointerEnter(second);

      expect(tooltipFor("Second")).toHaveAttribute("aria-hidden", "false");
      expect(tooltipFor("First")).toHaveAttribute("aria-hidden", "true");
      expect(tooltipFor("First")).toHaveAttribute("data-transition", "none");
    });

    it("ignores touch input", () => {
      render(
        <TooltipEngine Message="Touch">
          <Target state="idle" />
        </TooltipEngine>,
      );
      const button = screen.getByRole("button");

      fireEvent.pointerDown(button, { pointerType: "touch" });
      fireEvent.pointerEnter(button, { pointerType: "touch" });
      act(() => button.focus());
      advance(1000);
      expect(tooltipFor("Touch")).toHaveAttribute("aria-hidden", "true");
    });
  });

  it("describes the trigger element by the tooltip", async () => {
    render(
      <TooltipEngine Message="Description">
        <button type="button" aria-describedby="existing">
          Trigger
        </button>
      </TooltipEngine>,
    );
    fireEvent.pointerEnter(screen.getByRole("button"));
    const tooltip = await screen.findByRole("tooltip");
    expect(
      screen.getByRole("button").getAttribute("aria-describedby")?.split(" "),
    ).toEqual(["existing", tooltip.id]);
  });
});
