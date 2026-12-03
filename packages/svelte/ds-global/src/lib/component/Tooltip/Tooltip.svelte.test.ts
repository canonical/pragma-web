import { describe, expect, it, vi } from "vitest";
import { page } from "vitest/browser";
import { render } from "vitest-browser-svelte";
import Tooltip from "./Tooltip.svelte";
import { content, contentText, icon } from "./test.fixtures.svelte";

describe("Tooltip component", () => {
  it("renders with children", async () => {
    await render(Tooltip, { children: content });
    expect(document.body.textContent).toContain(contentText);
  });

  it("applies the correct CSS classes", async () => {
    await render(Tooltip, { children: content, isOpen: true });
    const tooltip = page.getByRole("tooltip");
    await expect.element(tooltip).toHaveClass("ds", "tooltip", "contrasted");
  });

  it("applies additional classes", async () => {
    await render(Tooltip, {
      children: content,
      isOpen: true,
      class: "class1 class2",
    });
    await expect
      .element(page.getByRole("tooltip"))
      .toHaveClass("ds", "tooltip", "class1", "class2");
  });

  it("applies style", async () => {
    await render(Tooltip, {
      children: content,
      isOpen: true,
      style: "background-color: red;",
    });
    await expect
      .element(page.getByRole("tooltip"))
      .toHaveStyle("background-color: rgb(255, 0, 0)");
  });

  it("applies id", async () => {
    await render(Tooltip, { children: content, isOpen: true, id: "test-id" });
    await expect
      .element(page.getByRole("tooltip"))
      .toHaveAttribute("id", "test-id");
  });

  it("sets aria-hidden to true and hides when closed", async () => {
    const { container } = await render(Tooltip, {
      children: content,
      isOpen: false,
    });
    const tooltipElement = container.querySelector("[role='tooltip']");
    expect(tooltipElement).toHaveAttribute("aria-hidden", "true");
    expect(tooltipElement).not.toBeVisible();
  });

  it("sets aria-hidden to false and shows when open", async () => {
    await render(Tooltip, { children: content, isOpen: true });
    const tooltip = page.getByRole("tooltip");
    await expect.element(tooltip).toHaveAttribute("aria-hidden", "false");
    await expect.element(tooltip).toBeVisible();
  });

  it("applies zIndex", async () => {
    await render(Tooltip, { children: content, isOpen: true, zIndex: 100 });
    await expect.element(page.getByRole("tooltip")).toHaveStyle("z-index: 100");
  });

  it("calls onpointerenter when the pointer enters", async () => {
    const onpointerenter = vi.fn();
    const { container } = await render(Tooltip, {
      children: content,
      isOpen: true,
      onpointerenter,
    });
    container
      .querySelector("[role='tooltip']")
      ?.dispatchEvent(new PointerEvent("pointerenter"));
    expect(onpointerenter).toHaveBeenCalled();
  });

  it("calls onfocus when focused", async () => {
    const onfocus = vi.fn();
    const { container } = await render(Tooltip, {
      children: content,
      isOpen: true,
      onfocus,
    });
    container
      .querySelector("[role='tooltip']")
      ?.dispatchEvent(new FocusEvent("focus"));
    expect(onfocus).toHaveBeenCalled();
  });

  it("renders a decorative leading icon before the text", async () => {
    const { container } = await render(Tooltip, {
      children: content,
      icon,
      isOpen: true,
    });
    const rowElement = container.querySelector(".content");
    expect(rowElement?.firstElementChild).toHaveClass("icon");
    expect(rowElement?.firstElementChild).toHaveAttribute(
      "aria-hidden",
      "true",
    );
    expect(rowElement?.lastElementChild).toHaveClass("text");
  });

  it("reads its colours from the contrasted surface, without a border", async () => {
    const { container } = await render(Tooltip, {
      children: content,
      isOpen: true,
      style:
        "--surface-color-background: rgb(1, 2, 3); --surface-color-text: rgb(4, 5, 6);",
    });
    const style = getComputedStyle(
      container.querySelector("[role='tooltip']") as Element,
    );
    expect(style.backgroundColor).toBe("rgb(1, 2, 3)");
    expect(style.color).toBe("rgb(4, 5, 6)");
    expect(style.borderTopWidth).toBe("0px");
    expect(style.borderTopLeftRadius).toBe("0px");
  });
});
