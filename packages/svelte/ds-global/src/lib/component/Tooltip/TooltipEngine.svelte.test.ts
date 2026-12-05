import { afterEach, describe, expect, it, vi } from "vitest";
import { page } from "vitest/browser";
import { render } from "vitest-browser-svelte";
import TooltipEngine from "./TooltipEngine.svelte";
import Wrapper from "./TooltipEngineTestWrapper.fixtures.svelte";
import {
  icon,
  message,
  messageText,
  target,
  targetText,
} from "./test.fixtures.svelte";
import { supportsAnchorPositioning } from "./utils/index.js";

/** The tooltip root of the rendered message, wherever it was portalled. */
const findTooltip = () =>
  document.querySelector(".ds.tooltip") as HTMLElement | null;

/** Makes the browser report no CSS anchor positioning, for this test. */
const withoutAnchorPositioning = () =>
  vi.spyOn(CSS, "supports").mockReturnValue(false);

describe("TooltipEngine", () => {
  afterEach(() => {
    vi.restoreAllMocks();
    vi.useRealTimers();
  });

  it("renders children inside the target span", async () => {
    const { container } = await render(TooltipEngine, {
      children: target,
      message,
    });
    const targetSpanElement = container.querySelector(
      ".ds.tooltip-area > .target",
    );
    expect(targetSpanElement?.textContent).toBe(targetText);
  });

  it("renders the tooltip message on hover", async () => {
    await render(TooltipEngine, { children: target, message });
    page
      .getByText(targetText)
      .element()
      .dispatchEvent(new PointerEvent("pointerenter", { bubbles: true }));
    await expect.element(page.getByRole("tooltip")).toBeVisible();
    expect(findTooltip()?.textContent).toBe(messageText);
  });

  it("renders the tooltip message on focus, and hides it on blur", async () => {
    await render(Wrapper, { text: messageText });
    const button = page.getByRole("button");
    (button.element() as HTMLButtonElement).focus();
    await expect.element(page.getByRole("tooltip")).toBeVisible();
    (button.element() as HTMLButtonElement).blur();
    await expect
      .poll(() => findTooltip()?.getAttribute("aria-hidden"))
      .toBe("true");
    await expect.poll(() => findTooltip()).not.toBeVisible();
  });

  it("hides the tooltip message on pointer leave", async () => {
    const { container } = await render(TooltipEngine, {
      children: target,
      message,
    });
    const areaElement = container.querySelector(
      ".ds.tooltip-area",
    ) as HTMLElement;
    areaElement.dispatchEvent(new PointerEvent("pointerenter"));
    await expect.element(page.getByRole("tooltip")).toBeVisible();
    areaElement.dispatchEvent(new PointerEvent("pointerleave"));
    await expect
      .poll(() => findTooltip()?.getAttribute("aria-hidden"))
      .toBe("true");
  });

  it("keeps the tooltip open while the pointer is over it", async () => {
    vi.useFakeTimers();
    const { container } = await render(TooltipEngine, {
      children: target,
      message,
    });
    const areaElement = container.querySelector(
      ".ds.tooltip-area",
    ) as HTMLElement;
    areaElement.dispatchEvent(new PointerEvent("pointerenter"));
    await vi.advanceTimersByTimeAsync(400);
    areaElement.dispatchEvent(new PointerEvent("pointerleave"));
    findTooltip()?.dispatchEvent(new PointerEvent("pointerenter"));
    await vi.advanceTimersByTimeAsync(1000);
    expect(findTooltip()).toHaveAttribute("aria-hidden", "false");

    findTooltip()?.dispatchEvent(new PointerEvent("pointerleave"));
    await vi.advanceTimersByTimeAsync(400);
    expect(findTooltip()).toHaveAttribute("aria-hidden", "true");
  });

  it("associates the target with the tooltip", async () => {
    const { container } = await render(TooltipEngine, {
      children: target,
      message,
    });
    const targetSpanElement = container.querySelector(".target") as HTMLElement;
    const id = targetSpanElement.getAttribute("aria-describedby");
    expect(id).toBeTruthy();
    expect(findTooltip()?.id).toBe(id);
  });

  it("renders the message beside its target by default", async () => {
    const { container } = await render(TooltipEngine, {
      children: target,
      message,
    });
    expect(findTooltip()?.parentElement).toBe(
      container.querySelector(".ds.tooltip-area"),
    );
  });

  it("portals the message to parentElement when given", async () => {
    const parentElement = document.createElement("section");
    document.body.append(parentElement);
    await render(TooltipEngine, { children: target, message, parentElement });
    expect(findTooltip()?.parentElement).toBe(parentElement);
    parentElement.remove();
  });

  it("removes the portalled message when unmounted", async () => {
    const { unmount } = await render(TooltipEngine, {
      children: target,
      message,
    });
    expect(findTooltip()).not.toBeNull();
    unmount();
    expect(findTooltip()).toBeNull();
  });

  it("applies the area, target and message classes, styles and id", async () => {
    const { container } = await render(TooltipEngine, {
      children: target,
      message,
      open: true,
      class: "area-class",
      style: "color: rgb(0, 0, 255);",
      targetElementId: "target-id",
      targetElementClass: "target-class",
      targetElementStyle: "color: rgb(0, 128, 0);",
      messageElementClass: "test-message-class",
      messageElementStyle: "color: rgb(255, 0, 0);",
    });
    const areaElement = container.querySelector(
      ".ds.tooltip-area",
    ) as HTMLElement;
    expect(areaElement).toHaveClass("area-class");
    expect(areaElement).toHaveStyle("color: rgb(0, 0, 255)");
    const targetSpanElement = container.querySelector(".target") as HTMLElement;
    expect(targetSpanElement).toHaveAttribute("id", "target-id");
    expect(targetSpanElement).toHaveClass("target-class");
    expect(targetSpanElement).toHaveStyle("color: rgb(0, 128, 0)");
    await expect.element(page.getByRole("tooltip")).toBeVisible();
    expect(findTooltip()).toHaveClass("test-message-class");
    expect(findTooltip()).toHaveStyle("color: rgb(255, 0, 0)");
  });

  it("does not couple the arrow size to the distance prop", async () => {
    await render(TooltipEngine, {
      children: target,
      message,
      open: true,
      distance: "10px",
    });
    await expect.element(page.getByRole("tooltip")).toBeVisible();
    expect(
      findTooltip()?.style.getPropertyValue("--tooltip-spacing-arrow-size"),
    ).toBe("");
  });

  it("renders the tooltip on the contrasted surface", async () => {
    await render(TooltipEngine, { children: target, message, open: true });
    await expect.element(page.getByRole("tooltip")).toBeVisible();
    expect(findTooltip()).toHaveClass("contrasted");
  });

  it("renders a leading icon", async () => {
    await render(TooltipEngine, {
      children: target,
      message,
      icon,
      open: true,
    });
    await expect.element(page.getByRole("tooltip")).toBeVisible();
    expect(findTooltip()?.querySelector(".icon > svg")).not.toBeNull();
  });

  it("caps the width at the 284px default, over the message style", async () => {
    await render(TooltipEngine, {
      children: target,
      message,
      open: true,
      messageElementStyle: "max-width: 200px",
    });
    await expect.element(page.getByRole("tooltip")).toBeVisible();
    expect(findTooltip()?.style.maxWidth).toBe("284px");
    expect(getComputedStyle(findTooltip() as Element).maxWidth).toBe("284px");
  });

  it("renders the message as a live snippet, reactive to prop changes", async () => {
    const { rerender } = await render(Wrapper, { text: "Collapse" });
    page
      .getByRole("button")
      .element()
      .dispatchEvent(new PointerEvent("pointerenter", { bubbles: true }));
    await expect
      .element(page.getByRole("tooltip"))
      .toHaveTextContent("Collapse");
    await rerender({ text: "Expand" });
    await expect.element(page.getByRole("tooltip")).toHaveTextContent("Expand");
  });

  it("keeps the same target element identity across prop changes", async () => {
    const { container, rerender } = await render(Wrapper, {
      text: "Collapse",
      label: "expanded",
    });
    const beforeElement = container.querySelector(".ds.tooltip-area > .target");
    await rerender({ text: "Expand", label: "collapsed" });
    const afterElement = container.querySelector(".ds.tooltip-area > .target");
    expect(afterElement).toBe(beforeElement);
    expect(afterElement?.textContent).toBe("collapsed");
  });

  it("resolves placement and reveals role='tooltip' on hover and focus when preferredDirections is explicit", async () => {
    withoutAnchorPositioning();
    await render(Wrapper, {
      text: "Positioned tooltip",
      preferredDirections: ["block-end"],
    });
    const button = page.getByRole("button");
    expect(findTooltip()).toHaveAttribute("aria-hidden", "true");

    button
      .element()
      .dispatchEvent(new PointerEvent("pointerenter", { bubbles: true }));
    const tooltip = page.getByRole("tooltip");
    await expect.element(tooltip).toBeVisible();
    await expect.element(tooltip).toHaveAttribute("aria-hidden", "false");
    await expect.element(tooltip).toHaveClass("bottom");

    button
      .element()
      .dispatchEvent(new PointerEvent("pointerleave", { bubbles: true }));
    await expect
      .poll(() => findTooltip()?.getAttribute("aria-hidden"))
      .toBe("true");

    (button.element() as HTMLButtonElement).focus();
    await expect.element(tooltip).toBeVisible();
    await expect.element(tooltip).toHaveClass("bottom");
  });

  it("resolves placement and reveals role='tooltip' when controlled open with explicit preferredDirections", async () => {
    withoutAnchorPositioning();
    await render(Wrapper, {
      text: "Always open",
      open: true,
      preferredDirections: ["block-end"],
    });
    const tooltip = page.getByRole("tooltip");
    await expect.element(tooltip).toBeVisible();
    await expect.element(tooltip).toHaveAttribute("aria-hidden", "false");
    await expect.element(tooltip).toHaveClass("bottom");
  });

  it("points the arrow at the target and offsets the popup by the distance", async () => {
    withoutAnchorPositioning();
    await render(Wrapper, {
      text: "Arrow",
      open: true,
      preferredDirections: ["block-start"],
    });
    await expect.element(page.getByRole("tooltip")).toBeVisible();
    const style = findTooltip()?.style;
    expect(style?.getPropertyValue("--tooltip-arrow-offset-left")).toMatch(
      /px$/,
    );
    expect(style?.marginBottom).toBe("16px");
  });

  it("ignores the pointer leaving and blur when controlled open", async () => {
    vi.useFakeTimers();
    await render(Wrapper, { text: "Pinned", open: true });
    const button = page.getByRole("button").element() as HTMLButtonElement;
    button.dispatchEvent(new PointerEvent("pointerleave", { bubbles: true }));
    button.focus();
    button.blur();
    await vi.advanceTimersByTimeAsync(1000);
    expect(findTooltip()).toHaveAttribute("aria-hidden", "false");
  });

  it("stays closed when controlled closed", async () => {
    vi.useFakeTimers();
    const { container } = await render(TooltipEngine, {
      children: target,
      message,
      open: false,
    });
    container
      .querySelector(".ds.tooltip-area")
      ?.dispatchEvent(new PointerEvent("pointerenter"));
    await vi.advanceTimersByTimeAsync(300);
    expect(findTooltip()).toHaveAttribute("aria-hidden", "true");
  });

  describe("open and close behaviour", () => {
    /** The tooltip root holding the given message text. */
    const tooltipFor = (text: string) =>
      [...document.querySelectorAll<HTMLElement>(".ds.tooltip")].find(
        (element) => element.textContent === text,
      ) as HTMLElement;

    const pointer = (element: Element, type: string, pointerType = "mouse") =>
      element.dispatchEvent(
        new PointerEvent(type, { bubbles: true, pointerType }),
      );

    it("opens 400ms after hover and closes 400ms after the pointer leaves", async () => {
      vi.useFakeTimers();
      await render(Wrapper, { text: "Delayed" });
      const button = page.getByRole("button").element();

      pointer(button, "pointerenter");
      await vi.advanceTimersByTimeAsync(399);
      expect(tooltipFor("Delayed")).toHaveAttribute("aria-hidden", "true");
      await vi.advanceTimersByTimeAsync(1);
      expect(tooltipFor("Delayed")).toHaveAttribute("aria-hidden", "false");

      pointer(button, "pointerleave");
      await vi.advanceTimersByTimeAsync(399);
      expect(tooltipFor("Delayed")).toHaveAttribute("aria-hidden", "false");
      await vi.advanceTimersByTimeAsync(1);
      expect(tooltipFor("Delayed")).toHaveAttribute("aria-hidden", "true");
    });

    it("cancels opening when the pointer leaves before the delay elapses", async () => {
      vi.useFakeTimers();
      await render(Wrapper, { text: "Cancelled" });
      const button = page.getByRole("button").element();

      pointer(button, "pointerenter");
      await vi.advanceTimersByTimeAsync(200);
      pointer(button, "pointerleave");
      await vi.advanceTimersByTimeAsync(1000);
      expect(tooltipFor("Cancelled")).toHaveAttribute("aria-hidden", "true");
    });

    it("opens on focus after the delay and closes on Escape without moving focus", async () => {
      vi.useFakeTimers();
      await render(Wrapper, { text: "Focused" });
      const button = page.getByRole("button").element() as HTMLButtonElement;

      button.focus();
      await vi.advanceTimersByTimeAsync(400);
      expect(tooltipFor("Focused")).toHaveAttribute("aria-hidden", "false");

      document.dispatchEvent(new KeyboardEvent("keydown", { key: "Enter" }));
      expect(tooltipFor("Focused")).toHaveAttribute("aria-hidden", "false");
      document.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape" }));
      await vi.advanceTimersByTimeAsync(0);
      expect(tooltipFor("Focused")).toHaveAttribute("aria-hidden", "true");
      expect(document.activeElement).toBe(button);
    });

    it("keeps one tooltip open, and opens the next one at once", async () => {
      vi.useFakeTimers();
      await render(Wrapper, { text: "First", label: "First trigger" });
      await render(Wrapper, { text: "Second", label: "Second trigger" });
      const first = page.getByRole("button", { name: "First trigger" });
      const second = page.getByRole("button", { name: "Second trigger" });

      pointer(first.element(), "pointerenter");
      await vi.advanceTimersByTimeAsync(400);
      pointer(first.element(), "pointerleave");
      pointer(second.element(), "pointerenter");
      await vi.advanceTimersByTimeAsync(0);

      expect(tooltipFor("Second")).toHaveAttribute("aria-hidden", "false");
      expect(tooltipFor("First")).toHaveAttribute("aria-hidden", "true");
      expect(tooltipFor("First")).toHaveAttribute("data-transition", "none");
    });

    it("ignores touch input", async () => {
      vi.useFakeTimers();
      await render(Wrapper, { text: "Touch" });
      const button = page.getByRole("button").element() as HTMLButtonElement;

      pointer(button, "pointerdown", "touch");
      pointer(button, "pointerenter", "touch");
      pointer(button, "pointerleave", "touch");
      button.focus();
      await vi.advanceTimersByTimeAsync(1000);
      expect(tooltipFor("Touch")).toHaveAttribute("aria-hidden", "true");
    });

    it("ignores the pointer on a disabled trigger", async () => {
      vi.useFakeTimers();
      await render(Wrapper, { text: "Disabled", disabled: true });
      const button = page.getByRole("button").element();

      pointer(button, "pointerenter");
      await vi.advanceTimersByTimeAsync(1000);
      expect(tooltipFor("Disabled")).toHaveAttribute("aria-hidden", "true");
      pointer(button, "pointerleave");
    });

    it("calls the lifecycle callbacks", async () => {
      vi.useFakeTimers();
      const onshow = vi.fn();
      const onhide = vi.fn();
      const onenter = vi.fn();
      const onleave = vi.fn();
      const onfocus = vi.fn();
      const onblur = vi.fn();
      await render(Wrapper, {
        text: "Callbacks",
        onshow,
        onhide,
        onenter,
        onleave,
        onfocus,
        onblur,
      });
      const button = page.getByRole("button").element() as HTMLButtonElement;

      pointer(button, "pointerenter");
      await vi.advanceTimersByTimeAsync(400);
      pointer(button, "pointerleave");
      await vi.advanceTimersByTimeAsync(400);
      button.focus();
      button.blur();
      expect(onenter).toHaveBeenCalledOnce();
      expect(onleave).toHaveBeenCalledOnce();
      expect(onshow).toHaveBeenCalledOnce();
      expect(onhide).toHaveBeenCalledOnce();
      expect(onfocus).toHaveBeenCalledOnce();
      expect(onblur).toHaveBeenCalledOnce();
    });
  });

  it("describes the trigger element by the tooltip", async () => {
    await render(Wrapper, { text: "Description" });
    const id = page
      .getByRole("button")
      .element()
      .getAttribute("aria-describedby");
    expect(id).toBeTruthy();
    expect(findTooltip()?.id).toBe(id);
  });

  describe("placement", () => {
    it("tethers the tooltip with CSS where anchor positioning is supported", async () => {
      vi.spyOn(CSS, "supports").mockReturnValue(true);
      await render(Wrapper, {
        text: "Anchored",
        preferredDirections: ["block-end", "block-start"],
        distance: "12px",
        gutter: "8px",
        maxWidth: "200px",
        messageElementStyle: "color: rgb(255, 0, 0)",
      });
      const tooltip = findTooltip() as HTMLElement;
      expect(tooltip).toHaveClass("block-end");
      expect(tooltip).toHaveAttribute("popover", "manual");
      expect(tooltip.style.color).toBe("rgb(255, 0, 0)");
      expect(tooltip.style.maxWidth).toBe("200px");
      expect(tooltip.style.getPropertyValue("--tooltip-distance")).toBe("12px");
      expect(tooltip.style.getPropertyValue("--tooltip-gutter")).toBe("8px");
      expect(
        tooltip.style.getPropertyValue("--tooltip-position-try-fallbacks"),
      ).toBe("--tooltip-placement-block-start");
      expect(tooltip.style.top).toBe("");
    });

    it.each([
      [
        "an aligned placement",
        { preferredDirections: [{ side: "block-end", align: "start" }] },
      ],
      ["a gutter per edge", { gutter: "8px 16px" }],
    ] as const)("places a tooltip with %s by script", async (_, options) => {
      vi.spyOn(CSS, "supports").mockReturnValue(true);
      await render(Wrapper, { text: "Scripted", open: true, ...options });
      await expect.element(page.getByRole("tooltip")).toBeVisible();
      expect(findTooltip()).not.toHaveClass("block-start");
      expect(findTooltip()).not.toHaveClass("block-end");
    });

    it("places a tooltip moved into parentElement by script", async () => {
      vi.spyOn(CSS, "supports").mockReturnValue(true);
      const parentElement = document.createElement("section");
      document.body.append(parentElement);
      await render(Wrapper, { text: "Moved", open: true, parentElement });
      await expect.element(page.getByRole("tooltip")).toBeVisible();
      expect(findTooltip()?.parentElement).toBe(parentElement);
      expect(findTooltip()).not.toHaveClass("block-start");
      parentElement.remove();
    });

    it("marks the area hydrated once mounted", async () => {
      const { container } = await render(Wrapper, { text: "Hydrated" });
      await expect
        .poll(() =>
          container
            .querySelector(".ds.tooltip-area")
            ?.getAttribute("data-hydrated"),
        )
        .toBe("");
    });

    it("shows the open tooltip as a popover and hides it when it closes", async () => {
      const { rerender } = await render(Wrapper, {
        text: "Popover",
        open: true,
      });
      await expect
        .poll(() => findTooltip()?.matches(":popover-open"))
        .toBe(true);
      await rerender({ open: false });
      await expect
        .poll(() => findTooltip()?.matches(":popover-open"))
        .toBe(false);
    });

    it("keeps the closed tooltip hidden without the Popover API", async () => {
      const descriptor = Object.getOwnPropertyDescriptor(
        HTMLElement.prototype,
        "showPopover",
      ) as PropertyDescriptor;
      Reflect.deleteProperty(HTMLElement.prototype, "showPopover");
      try {
        await render(Wrapper, { text: "No popover", open: true });
        expect(findTooltip()).toHaveAttribute("aria-hidden", "false");
        expect(findTooltip()?.matches(":popover-open")).toBe(false);
      } finally {
        Object.defineProperty(HTMLElement.prototype, "showPopover", descriptor);
      }
    });

    it("opens the tooltip on hover and focus with CSS alone before hydration", async () => {
      const { container } = await render(Wrapper, { text: "Script-free" });
      const area = container.querySelector(".ds.tooltip-area") as HTMLElement;
      await expect.poll(() => area.hasAttribute("data-hydrated")).toBe(true);
      area.removeAttribute("data-hydrated");
      await page.getByRole("button").hover();
      await expect
        .poll(() => getComputedStyle(findTooltip() as Element).visibility)
        .toBe("visible");
    });

    it.runIf(supportsAnchorPositioning())(
      "places the tooltip above its target, a distance away, and flips it below near the top",
      async () => {
        const { container } = await render(Wrapper, {
          text: "Tethered",
          open: true,
          style:
            "position: fixed; inset-block-start: 200px; inset-inline-start: 200px;",
        });
        const button = page.getByRole("button").element();
        const tooltip = findTooltip() as HTMLElement;
        await expect.poll(() => tooltip.matches(":popover-open")).toBe(true);
        const above = tooltip.getBoundingClientRect();
        const anchor = button.getBoundingClientRect();
        expect(Math.round(anchor.top - above.bottom)).toBe(16);

        (
          container.querySelector(".ds.tooltip-area") as HTMLElement
        ).style.insetBlockStart = "4px";
        await expect
          .poll(() =>
            Math.round(
              tooltip.getBoundingClientRect().top -
                button.getBoundingClientRect().bottom,
            ),
          )
          .toBe(16);
      },
    );
  });
});
