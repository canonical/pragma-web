/* @canonical/generator-ds 0.17.1 */

import { type ComponentProps, flushSync } from "svelte";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { type Locator, userEvent } from "vitest/browser";
import type { RenderResult } from "vitest-browser-svelte";
import { render } from "vitest-browser-svelte";
import Component from "./TooltipEngine.svelte";
import {
  children,
  childrenLabel,
  icon,
  iconLabel,
  trigger,
  triggerLabel,
} from "./test.fixtures.svelte";
import { ChainingManager } from "./utils/index.js";

vi.mock("./utils/ChainingManager.js", async (importActual) => {
  const { ChainingManager: OriginalChainingManager } = await importActual<{
    ChainingManager: typeof ChainingManager;
  }>();

  let manager = new OriginalChainingManager();

  beforeEach(() => {
    manager = new OriginalChainingManager();
  });

  class Mock implements Pick<ChainingManager, keyof ChainingManager> {
    get chaining() {
      return manager.chaining;
    }

    acquire(owner: Parameters<ChainingManager["acquire"]>[0]) {
      return manager.acquire(owner);
    }
  }

  return {
    ChainingManager: Mock,
  };
});

describe("TooltipEngine component", () => {
  afterEach(() => {
    vi.restoreAllMocks();
    vi.useRealTimers();
  });

  const baseProps = {
    trigger,
    children,
  } satisfies ComponentProps<typeof Component>;

  it("renders", async () => {
    const page = await render(Component, { ...baseProps });
    await expect.element(componentLocator(page, true)).toBeInTheDocument();
  });

  describe("attributes", () => {
    it.each([
      ["id", "test-id"],
      ["aria-label", "test-aria-label"],
    ])("applies %s", async (attribute, expected) => {
      const page = await render(Component, {
        ...baseProps,
        [attribute]: expected,
      });
      await expect
        .element(componentLocator(page, true))
        .toHaveAttribute(attribute, expected);
    });

    it("applies classes", async () => {
      const page = await render(Component, {
        ...baseProps,
        class: "test-class",
      });
      await expect
        .element(componentLocator(page, true))
        .toHaveClass("test-class");
      await expect.element(componentLocator(page, true)).toHaveClass("ds");
      await expect.element(componentLocator(page, true)).toHaveClass("tooltip");
    });

    it("applies style", async () => {
      const page = await render(Component, {
        ...baseProps,
        style: "color: orange;",
      });
      await expect
        .element(componentLocator(page, true))
        .toHaveStyle({ color: "orange" });
    });

    it("applies z-index", async () => {
      const page = await render(Component, { ...baseProps, zIndex: 100 });
      await expect
        .element(componentLocator(page, true))
        .toHaveStyle({ zIndex: "100" });
    });
  });

  describe("Applies aria-describedby to trigger", () => {
    it("if id not provided", async () => {
      const page = await render(Component, { ...baseProps });
      const button = page.getByRole("button", { name: triggerLabel });
      const tooltip = page.getByRole("tooltip", { includeHidden: true });
      await expect
        .element(button)
        .toHaveAttribute(
          "aria-describedby",
          tooltip.element().getAttribute("id"),
        );
    });

    it("if id is provided", async () => {
      const page = await render(Component, { id: "test-id", ...baseProps });
      const button = page.getByRole("button", { name: triggerLabel });
      await expect
        .element(button)
        .toHaveAttribute("aria-describedby", "test-id");
    });
  });

  describe("applies callbacks", () => {
    it("calls lifecycle callbacks and pointer handlers on the tooltip", async () => {
      vi.useFakeTimers();
      const onshow = vi.fn();
      const onhide = vi.fn();
      const onpointerenter = vi.fn();
      const onpointerleave = vi.fn();
      const page = await render(Component, {
        ...baseProps,
        activateDelay: 100,
        deactivateDelay: 100,
        onshow,
        onhide,
        onpointerenter,
        onpointerleave,
      });
      const button = page.getByRole("button", { name: triggerLabel }).element();

      button.dispatchEvent(
        new PointerEvent("pointerenter", { pointerType: "mouse" }),
      );
      flushSync();
      expect(onshow).toHaveBeenCalledTimes(0);
      expect(onpointerenter).not.toHaveBeenCalled();

      vi.advanceTimersByTime(100);
      flushSync();
      expect(onshow).toHaveBeenCalledTimes(1);

      const tooltip = page.getByRole("tooltip").element();
      const tooltipPointerEnter = new PointerEvent("pointerenter", {
        pointerType: "mouse",
      });
      tooltip.dispatchEvent(tooltipPointerEnter);
      flushSync();
      expect(onpointerenter).toHaveBeenCalledTimes(1);
      expect(onpointerenter).toHaveBeenCalledWith(tooltipPointerEnter);

      const tooltipPointerLeave = new PointerEvent("pointerleave", {
        pointerType: "mouse",
      });
      tooltip.dispatchEvent(tooltipPointerLeave);
      flushSync();
      expect(onpointerleave).toHaveBeenCalledTimes(1);
      expect(onpointerleave).toHaveBeenCalledWith(tooltipPointerLeave);

      button.dispatchEvent(
        new PointerEvent("pointerleave", { pointerType: "mouse" }),
      );
      flushSync();
      expect(onhide).toHaveBeenCalledTimes(0);

      vi.advanceTimersByTime(100);
      flushSync();

      expect(onhide).toHaveBeenCalledTimes(1);
    });
  });

  describe("is shown", () => {
    // Seems like `button.hover()` is very flaky in firefox, so it needs some retries. If this is really bad, maybe we should skip hover tests in firefox altogether?
    it("on trigger hover", { retry: 3 }, async () => {
      const page = await render(Component, {
        ...baseProps,
        activateDelay: 0,
        deactivateDelay: 0,
      });
      const button = page.getByRole("button", { name: triggerLabel });
      await expect
        .element(page.getByRole("tooltip", { includeHidden: true }))
        .not.toBeVisible();
      await button.hover();
      await expect.element(page.getByRole("tooltip")).toBeVisible();
      await button.unhover();
      await expect
        .element(page.getByRole("tooltip", { includeHidden: true }))
        .not.toBeVisible();
    });

    it("on trigger focus", async () => {
      const page = await render(Component, {
        ...baseProps,
        activateDelay: 0,
        deactivateDelay: 0,
      });
      const button = page.getByRole("button", { name: triggerLabel });
      await expect
        .element(page.getByRole("tooltip", { includeHidden: true }))
        .not.toBeVisible();
      (button.element() as HTMLElement).focus();
      await expect.element(page.getByRole("tooltip")).toBeVisible();
      (button.element() as HTMLElement).blur();
      await expect
        .element(page.getByRole("tooltip", { includeHidden: true }))
        .not.toBeVisible();
    });

    it("if mouse moves from trigger to tooltip", async () => {
      const page = await render(Component, {
        ...baseProps,
        activateDelay: 0,
        deactivateDelay: 0,
      });
      const button = page.getByRole("button", { name: triggerLabel });
      const tooltip = page.getByRole("tooltip", { includeHidden: true });
      await expect.element(tooltip).not.toBeVisible();
      await button.hover();
      await expect.element(page.getByRole("tooltip")).toBeVisible();
      await tooltip.hover();
      await expect.element(page.getByRole("tooltip")).toBeVisible();
      await tooltip.unhover();
      await expect.element(tooltip).not.toBeVisible();
    });

    it("after delay", async () => {
      vi.useFakeTimers();
      const page = await render(Component, {
        ...baseProps,
        activateDelay: 350,
        deactivateDelay: 0,
      });
      const button = page.getByRole("button", { name: triggerLabel });
      await expect
        .element(page.getByRole("tooltip", { includeHidden: true }))
        .not.toBeVisible();
      await button.hover();
      vi.advanceTimersByTime(100);
      await expect
        .element(page.getByRole("tooltip", { includeHidden: true }))
        .not.toBeVisible();
      vi.advanceTimersByTime(250);
      await expect.element(page.getByRole("tooltip")).toBeVisible();
      vi.useRealTimers();
    });

    it("immediately while another tooltip is visible or during the chaining window", async () => {
      vi.useFakeTimers();
      const first = await render(Component, {
        ...baseProps,
        activateDelay: 350,
        deactivateDelay: 0,
      });
      const second = await render(Component, {
        ...baseProps,
        activateDelay: 350,
        deactivateDelay: 0,
      });
      const firstButton = first
        .getByRole("button", { name: triggerLabel })
        .nth(0);
      const secondButton = second
        .getByRole("button", { name: triggerLabel })
        .nth(1);
      const firstTooltip = first
        .getByRole("tooltip", { includeHidden: true })
        .nth(0);
      const secondTooltip = second
        .getByRole("tooltip", { includeHidden: true })
        .nth(1);

      (firstButton.element() as HTMLElement).focus();
      await expect.element(firstTooltip).not.toBeVisible();
      vi.advanceTimersByTime(350);
      await expect.element(firstTooltip).toBeVisible();
      vi.advanceTimersByTime(1000);

      await secondButton.hover();
      await expect.element(secondTooltip).toBeVisible();
      await expect.element(firstTooltip).not.toBeVisible();

      await secondButton.unhover();
      await expect.element(secondTooltip).not.toBeVisible();
      vi.advanceTimersByTime(100);
      await secondButton.hover();
      await expect.element(secondTooltip).toBeVisible();

      await secondButton.unhover();
      await expect.element(secondTooltip).not.toBeVisible();
      (firstButton.element() as HTMLElement).blur();
      await expect.element(firstTooltip).not.toBeVisible();
      vi.advanceTimersByTime(100);
      await secondButton.hover();
      await expect.element(secondTooltip).toBeVisible();
      await secondButton.unhover();
      await expect.element(secondTooltip).not.toBeVisible();
      vi.advanceTimersByTime(350);
      await secondButton.hover();
      await expect.element(secondTooltip).not.toBeVisible();
      vi.advanceTimersByTime(350);
      await expect.element(secondTooltip).toBeVisible();
      await secondButton.unhover();
      vi.useRealTimers();
    });
  });

  describe("updates its position", () => {
    it("while visible during the close delay when the window resizes", async () => {
      const page = await render(Component, {
        ...baseProps,
        activateDelay: 0,
        deactivateDelay: 5000,
        autoFit: false,
        preferredDirections: ["block-start"],
      });
      const button = page.getByRole("button", { name: triggerLabel }).element();
      const tooltip = page.getByRole("tooltip", { includeHidden: true });
      const tooltipElement = tooltip.element() as HTMLElement;
      button.style.cssText = "position: fixed; top: 200px; left: 100px;";
      button.dispatchEvent(new FocusEvent("focus"));

      await expect.element(tooltip).toBeVisible();
      await expect
        .poll(() =>
          Number.isFinite(Number.parseFloat(tooltipElement.style.left)),
        )
        .toBe(true);
      const initialLeft = Number.parseFloat(tooltipElement.style.left);

      button.dispatchEvent(new FocusEvent("blur"));
      flushSync();
      expect(tooltipElement).toHaveAttribute("aria-hidden", "false");
      button.style.left = "200px";
      window.dispatchEvent(new Event("resize"));

      await expect
        .poll(() => Number.parseFloat(tooltipElement.style.left))
        .toBeCloseTo(initialLeft + 100, 0);
      expect(tooltipElement).toHaveAttribute("aria-hidden", "false");
    });
  });

  describe("is hidden", () => {
    it("on touch input", async () => {
      vi.useFakeTimers();
      const page = await render(Component, {
        ...baseProps,
        activateDelay: 0,
        deactivateDelay: 0,
      });
      const button = page.getByRole("button", { name: triggerLabel }).element();
      const tooltip = page.getByRole("tooltip", { includeHidden: true });
      button.dispatchEvent(
        new PointerEvent("pointerdown", { pointerType: "touch" }),
      );
      button.dispatchEvent(
        new PointerEvent("pointerenter", { pointerType: "touch" }),
      );
      button.focus();
      await vi.advanceTimersByTimeAsync(1000);
      expect(tooltip.element()).not.toBeVisible();
    });

    it("after delay", async () => {
      vi.useFakeTimers();
      const page = await render(Component, {
        ...baseProps,
        activateDelay: 0,
        deactivateDelay: 350,
      });
      const button = page.getByRole("button", { name: triggerLabel });
      const tooltip = page.getByRole("tooltip", { includeHidden: true });
      await button.hover();
      vi.advanceTimersByTime(0);
      await expect.element(tooltip).toBeVisible();
      await button.unhover();
      vi.advanceTimersByTime(349);
      await expect.element(tooltip).toBeVisible();
      vi.advanceTimersByTime(1);
      await expect.element(tooltip).not.toBeVisible();
      vi.useRealTimers();
    });

    it("immediately when another opens during its close delay", async () => {
      vi.useFakeTimers();
      const first = await render(Component, {
        ...baseProps,
        activateDelay: 0,
        deactivateDelay: 500,
        style: "--motion-duration-slow: 2s",
      });
      const second = await render(Component, {
        ...baseProps,
        activateDelay: 500,
        deactivateDelay: 0,
      });
      const firstButton = first
        .getByRole("button", { name: triggerLabel })
        .nth(0)
        .element();
      const secondButton = second
        .getByRole("button", { name: triggerLabel })
        .nth(1)
        .element();
      const firstTooltip = first
        .getByRole("tooltip", { includeHidden: true })
        .nth(0)
        .element();
      const secondTooltip = second
        .getByRole("tooltip", { includeHidden: true })
        .nth(1)
        .element();

      firstButton.dispatchEvent(new FocusEvent("focus"));
      flushSync();
      vi.advanceTimersByTime(0);
      flushSync();
      expect(firstTooltip).toBeVisible();

      firstButton.dispatchEvent(new FocusEvent("blur"));
      flushSync();
      vi.advanceTimersByTime(250);
      flushSync();
      expect(firstTooltip).toBeVisible();

      secondButton.dispatchEvent(new FocusEvent("focus"));
      flushSync();
      expect(secondTooltip).toBeVisible();
      expect(firstTooltip).not.toBeVisible();
    });
  });

  describe("closeOnEscape", () => {
    it("closes immediately on Escape despite the default close delay", async () => {
      vi.useFakeTimers();
      const page = await render(Component, {
        ...baseProps,
        activateDelay: 0,
      });
      const button = page.getByRole("button", { name: triggerLabel });
      const tooltip = page.getByRole("tooltip", { includeHidden: true });

      (button.element() as HTMLElement).focus();
      await vi.advanceTimersByTimeAsync(0);
      await expect.element(tooltip).toBeVisible();

      await userEvent.keyboard("{Escape}");
      await expect.element(tooltip).not.toBeVisible();
      await expect.element(tooltip).toHaveAttribute("data-transition", "none");

      await vi.advanceTimersByTimeAsync(400);
      await expect.element(tooltip).not.toBeVisible();
    });

    it("stays open on Escape when disabled", async () => {
      vi.useFakeTimers();
      const page = await render(Component, {
        ...baseProps,
        activateDelay: 0,
        deactivateDelay: 0,
        closeOnEscape: false,
      });
      const button = page.getByRole("button", { name: triggerLabel });
      const tooltip = page.getByRole("tooltip", { includeHidden: true });
      (button.element() as HTMLElement).focus();
      await vi.advanceTimersByTimeAsync(0);
      expect(tooltip.element()).toBeVisible();
      await userEvent.keyboard("{Escape}");
      await vi.advanceTimersByTimeAsync(0);
      expect(tooltip.element()).toBeVisible();
    });
  });

  describe("when open is controlled", () => {
    it.each([false, true])(
      "keeps open=%s despite trigger interactions and Escape without acquiring chaining",
      async (open) => {
        vi.useFakeTimers();
        const acquire = vi.spyOn(ChainingManager.prototype, "acquire");
        const onshow = vi.fn();
        const onhide = vi.fn();
        const page = await render(Component, {
          ...baseProps,
          open,
          activateDelay: 100,
          deactivateDelay: 100,
          onshow,
          onhide,
        });
        const button = page
          .getByRole("button", { name: triggerLabel })
          .element();
        const tooltip = page
          .getByRole("tooltip", { includeHidden: true })
          .element();

        button.dispatchEvent(new FocusEvent("focus"));
        button.dispatchEvent(
          new PointerEvent("pointerenter", { pointerType: "mouse" }),
        );
        button.dispatchEvent(
          new KeyboardEvent("keydown", { key: "Enter", bubbles: true }),
        );
        flushSync();
        vi.advanceTimersByTime(100);
        flushSync();
        expect(tooltip).toHaveAttribute("aria-hidden", String(!open));
        expect(acquire).not.toHaveBeenCalled();

        window.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape" }));
        flushSync();
        expect(tooltip).toHaveAttribute("aria-hidden", String(!open));
        expect(tooltip).not.toHaveAttribute("data-transition", "none");

        button.dispatchEvent(new FocusEvent("blur"));
        button.dispatchEvent(
          new PointerEvent("pointerleave", { pointerType: "mouse" }),
        );
        flushSync();
        vi.advanceTimersByTime(100);
        flushSync();
        expect(tooltip).toHaveAttribute("aria-hidden", String(!open));
        expect(acquire).not.toHaveBeenCalled();
        expect(onshow).not.toHaveBeenCalled();
        expect(onhide).not.toHaveBeenCalled();

        await page.rerender({ open: !open });
        vi.advanceTimersByTime(100);
        flushSync();
        expect(tooltip).toHaveAttribute("aria-hidden", String(open));
        expect(acquire).not.toHaveBeenCalled();
        expect(onshow).not.toHaveBeenCalled();
        expect(onhide).not.toHaveBeenCalled();
      },
    );
  });

  describe("Renders", () => {
    it("trigger", async () => {
      const page = await render(Component, { ...baseProps });
      const button = page.getByRole("button", { name: triggerLabel });
      await expect.element(button).toBeInTheDocument();
    });

    it("tooltip", async () => {
      const page = await render(Component, { ...baseProps });
      const tooltip = componentLocator(page, true);
      await expect.element(tooltip).toBeInTheDocument();
      await expect.element(tooltip).toHaveTextContent(childrenLabel);
    });

    it("icon", async () => {
      const page = await render(Component, { ...baseProps, icon });
      const tooltip = componentLocator(page, true);
      await expect.element(tooltip.getByText(iconLabel)).toBeInTheDocument();
    });

    it("not visible by default", async () => {
      const page = await render(Component, { ...baseProps });
      const tooltip = componentLocator(page, true);
      await expect.element(tooltip).not.toBeVisible();
    });
  });

  describe("applies the collision gutter", () => {
    it("by flipping away from a side that fits the viewport but not the gutter", async () => {
      const page = await render(Component, {
        ...baseProps,
        activateDelay: 0,
        autoFit: false,
        preferredDirections: ["block-start", "block-end"],
        style: "height: 20px; box-sizing: border-box;",
      });
      const button = page.getByRole("button", { name: triggerLabel }).element();
      // With the 12px trigger distance, the tooltip would start 12px from the top.
      button.style.cssText = "position: fixed; top: 44px; left: 50%;";
      button.focus();
      const tooltip = componentLocator(page);
      await expect.element(tooltip).toHaveAttribute("data-placement", "bottom");
      await page.rerender({ gutter: "0px 24px" });
      await expect.element(tooltip).toHaveAttribute("data-placement", "top");
    });
  });

  describe("preferredDirections", () => {
    it.each([
      [["block-start", "block-end"], "bottom"],
      [["block-start", "inline-end", "block-end"], "right"],
    ] as const)(
      "tries %j in order and uses the first that fits",
      async (preferredDirections, expectedPlacement) => {
        const page = await render(Component, {
          ...baseProps,
          autoFit: false,
          activateDelay: 0,
          preferredDirections: [...preferredDirections],
        });
        const button = page
          .getByRole("button", { name: triggerLabel })
          .element();
        // Leave room inside the gutter for right and bottom, but not top.
        button.style.cssText = "position: fixed; top: 24px; left: 25%;";
        button.focus();
        await expect
          .element(componentLocator(page))
          .toHaveAttribute("data-placement", expectedPlacement);
      },
    );

    it("uses the only preferred direction when autoFit is false", async () => {
      const page = await render(Component, {
        ...baseProps,
        activateDelay: 0,
        autoFit: false,
        preferredDirections: ["block-start"],
      });
      (
        page
          .getByRole("button", { name: triggerLabel })
          .element() as HTMLElement
      ).focus();
      await expect
        .element(componentLocator(page))
        .toHaveAttribute("data-placement", "top");
    });

    it("uses only the first preferred direction and ignores the rest when autoFit is true", async () => {
      const page = await render(Component, {
        ...baseProps,
        activateDelay: 0,
        autoFit: true,
        preferredDirections: ["block-start", "inline-end"],
      });
      const button = page.getByRole("button", { name: triggerLabel }).element();
      // Top is blocked; both right and bottom fit.
      button.style.cssText = "position: fixed; top: 24px; left: 50%;";
      button.focus();
      const tooltip = componentLocator(page);
      await expect.element(tooltip).toHaveAttribute("data-placement", "bottom");

      await page.rerender({
        preferredDirections: ["inline-end", "block-start"],
      });
      await expect.element(tooltip).toHaveAttribute("data-placement", "right");
    });

    it("tries the other alignment on the same side, then the opposite side, before switching axes with autoFit", async () => {
      const page = await render(Component, {
        ...baseProps,
        activateDelay: 0,
        autoFit: true,
        preferredDirections: [{ side: "block-start", align: "start" }],
        gutter: "0px",
        style: "width: 160px;",
      });
      const button = page.getByRole("button", { name: triggerLabel }).element();
      // The tooltip is wider than the trigger, so start alignment overflows on the right.
      button.style.cssText =
        "position: fixed; right: 0; top: 50%; width: 64px;";
      button.focus();
      const tooltip = componentLocator(page);
      await expect
        .element(tooltip)
        .toHaveAttribute("data-placement", "top-end");

      button.style.top = "0";
      await expect
        .element(tooltip)
        .toHaveAttribute("data-placement", "bottom-end");

      button.style.height = "100%";
      await expect
        .element(tooltip)
        .toHaveAttribute("data-placement", "left-start");
    });

    it("resolves inline sides from the document direction", async () => {
      const root = document.documentElement;
      const previousDirection = root.dir;

      try {
        root.dir = "rtl";
        const page = await render(Component, {
          ...baseProps,
          activateDelay: 0,
          autoFit: false,
          preferredDirections: ["inline-start"],
        });
        const button = page
          .getByRole("button", { name: triggerLabel })
          .element();
        button.focus();
        const tooltip = componentLocator(page);
        await expect
          .element(tooltip)
          .toHaveAttribute("data-placement", "right");

        root.dir = "ltr";
        await expect.element(tooltip).toHaveAttribute("data-placement", "left");
      } finally {
        root.dir = previousDirection;
      }
    });

    it("uses the direction prop instead of the document direction", async () => {
      const root = document.documentElement;
      const previousDirection = root.dir;

      try {
        root.dir = "ltr";
        const page = await render(Component, {
          ...baseProps,
          activateDelay: 0,
          autoFit: false,
          direction: "rtl",
          preferredDirections: ["inline-start"],
        });
        page.getByRole("button", { name: triggerLabel }).element().focus();
        const tooltip = componentLocator(page);
        await expect
          .element(tooltip)
          .toHaveAttribute("data-placement", "right");

        await page.rerender({ direction: "ltr" });
        await expect.element(tooltip).toHaveAttribute("data-placement", "left");
      } finally {
        root.dir = previousDirection;
      }
    });

    it("mirrors block alignment in RTL", async () => {
      const root = document.documentElement;
      const previousDirection = root.dir;

      try {
        root.dir = "rtl";
        const page = await render(Component, {
          ...baseProps,
          activateDelay: 0,
          autoFit: false,
          preferredDirections: [{ side: "block-end", align: "start" }],
        });
        const button = page
          .getByRole("button", { name: triggerLabel })
          .element();
        button.focus();
        await expect
          .element(componentLocator(page))
          .toHaveAttribute("data-placement", "bottom-end");

        root.dir = "ltr";
        await expect
          .element(componentLocator(page))
          .toHaveAttribute("data-placement", "bottom-start");
      } finally {
        root.dir = previousDirection;
      }
    });
  });
});

function componentLocator(
  page: RenderResult<typeof Component>,
  includeHidden?: boolean,
): Locator {
  return page.getByRole("tooltip", { includeHidden });
}
