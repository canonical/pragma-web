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
import { TooltipEngine } from "./index.js";

const EXPLICIT_DIRECTIONS: readonly WindowFitmentSide[] = ["block-end"];

describe("TooltipEngine", () => {
  const Target = ({ state }: { state: string }) => (
    <button type="button">{`Target (${state})`}</button>
  );

  it("renders the message as a live prop â€” reactive to rerender", async () => {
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
    // One stable element across prop changes â€” switching between two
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
    expect(tooltip).toHaveClass("site", "bottom");
  });

  it("uses the trigger's nearest tier when the message mounts in a different tier", async () => {
    const renderTooltip = (
      tier: "app" | "docs",
      parentElement: HTMLElement,
    ) => (
      <div className="site">
        <div className={tier}>
          <TooltipEngine
            open
            Message="Portalled tooltip"
            messageElementClassName="consumer-message"
            parentElement={parentElement}
          >
            <Target state="pinned" />
          </TooltipEngine>
        </div>
      </div>
    );

    const portal = document.createElement("div");
    portal.className = "site";
    document.body.append(portal);

    const { rerender, unmount } = render(renderTooltip("docs", portal));
    try {
      const tooltip = await screen.findByRole("tooltip");
      expect(tooltip.parentElement).toBe(portal);
      expect(tooltip).toHaveClass("docs", "consumer-message");

      rerender(renderTooltip("app", portal));
      expect(await screen.findByRole("tooltip")).toBe(tooltip);
      expect(tooltip).toHaveClass("app");
      expect(tooltip).not.toHaveClass("docs");
    } finally {
      unmount();
      portal.remove();
    }
  });

  it("updates the existing open tooltip when a host's tier changes outside React", async () => {
    const renderTooltip = (open: boolean) => (
      <div className="site">
        <div className="app" data-testid="host">
          <TooltipEngine open={open} Message="Portalled tooltip">
            <Target state="pinned" />
          </TooltipEngine>
        </div>
      </div>
    );

    const { rerender } = render(renderTooltip(true));
    const host = screen.getByTestId("host");
    const tooltip = await screen.findByRole("tooltip");
    expect(tooltip).toHaveClass("app");

    host.className = "docs";
    await waitFor(() => expect(tooltip).toHaveClass("docs"));
    expect(tooltip).not.toHaveClass("app");
    expect(screen.getByRole("tooltip")).toBe(tooltip);

    rerender(renderTooltip(false));
    await act(async () => {
      host.className = "app";
    });
    expect(tooltip).toHaveClass("docs");

    rerender(renderTooltip(true));
    expect(await screen.findByRole("tooltip")).toBe(tooltip);
    expect(tooltip).toHaveClass("app");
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

  describe("max width", () => {
    const renderOpen = (messageElementStyle?: CSSProperties) =>
      render(
        <TooltipEngine
          open
          Message="Wrapped"
          messageElementStyle={messageElementStyle}
        >
          <Target state="sized" />
        </TooltipEngine>,
      );

    it("defaults to the --tooltip-max-width token", async () => {
      renderOpen();
      const tooltip = await screen.findByRole("tooltip");
      expect(tooltip.style.maxWidth).toBe("var(--tooltip-max-width)");
    });

    it("applies a maxWidth set in messageElementStyle", async () => {
      renderOpen({ maxWidth: 150 });
      const tooltip = await screen.findByRole("tooltip");
      expect(tooltip.style.maxWidth).toBe("150px");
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
