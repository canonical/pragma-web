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

/** The tooltip root of the rendered message, wherever it was portalled. */
const findTooltip = () =>
  document.querySelector(".ds.tooltip") as HTMLElement | null;

describe("TooltipEngine", () => {
  afterEach(() => {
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
    await vi.advanceTimersByTimeAsync(150);
    areaElement.dispatchEvent(new PointerEvent("pointerleave"));
    findTooltip()?.dispatchEvent(new PointerEvent("pointerenter"));
    await vi.advanceTimersByTimeAsync(300);
    expect(findTooltip()).toHaveAttribute("aria-hidden", "false");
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

  it("portals the message to document.body by default", async () => {
    const { container } = await render(TooltipEngine, {
      children: target,
      message,
    });
    expect(findTooltip()?.parentElement).toBe(document.body);
    expect(container.querySelector(".ds.tooltip")).toBeNull();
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

  it("caps the width at the disclosure's 350px default, over the CSS token", async () => {
    await render(TooltipEngine, {
      children: target,
      message,
      open: true,
      messageElementStyle: "max-width: 200px",
    });
    await expect.element(page.getByRole("tooltip")).toBeVisible();
    expect(findTooltip()?.style.maxWidth).toBe("350px");
    expect(getComputedStyle(findTooltip() as Element).maxWidth).toBe("350px");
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
});
