import type { ComponentProps } from "svelte";
import { describe, expect, it, vi } from "vitest";
import { userEvent } from "vitest/browser";
import { render } from "vitest-browser-svelte";
import Component from "./DropdownButton.svelte";
import Fixture from "./test.fixtures.svelte";

describe("DropdownButton component", () => {
  const groups = [
    [
      { value: "name", label: "Name" },
      { value: "level", label: "Level", disabled: true },
    ],
    [
      { value: "tenure", label: "Tenure" },
      { value: "team", label: "Team" },
    ],
  ];
  const baseProps = {
    groups,
    value: "name",
    "aria-label": "Sort by",
  } satisfies ComponentProps<typeof Component>;

  it.each(["rgb(255, 255, 255)", "rgb(0, 0, 0)"])(
    "uses surface text %s when no modifier overrides the trigger color",
    async (color) => {
      const page = await render(Component, baseProps);
      const trigger = page.getByRole("button", { name: "Sort by" }).element();
      const root = trigger.parentElement as HTMLElement;
      root.style.setProperty("--surface-color-text", color);
      trigger.style.setProperty("--modifier-color-text", "initial");
      await expect.poll(() => getComputedStyle(trigger).color).toBe(color);
    },
  );

  it("opens on the selected item and names the menu from its trigger", async () => {
    const page = await render(Component, baseProps);
    const trigger = page.getByRole("button", { name: "Sort by" });
    await expect.element(trigger).toHaveAttribute("aria-expanded", "false");
    await trigger.click();
    await expect.element(trigger).toHaveAttribute("aria-expanded", "true");
    await expect
      .element(page.getByRole("menu", { name: "Sort by" }))
      .toBeVisible();
    await expect
      .element(page.getByRole("menuitemradio", { name: "Name", exact: true }))
      .toHaveFocus();
    await expect.element(page.getByRole("separator")).toBeVisible();
  });

  it.each(["{Enter}", " "])(
    "opens with %s and focuses the selected item",
    async (key) => {
      const page = await render(Component, { ...baseProps, value: "tenure" });
      page.getByRole("button", { name: "Sort by" }).element().focus();
      await userEvent.keyboard(key);
      await expect
        .element(
          page.getByRole("menuitemradio", { name: "Tenure", exact: true }),
        )
        .toHaveFocus();
    },
  );

  it.each(["ArrowDown", "ArrowUp"])("opens with %s", async (key) => {
    const page = await render(Component, { ...baseProps, value: "tenure" });
    page.getByRole("button", { name: "Sort by" }).element().focus();
    await userEvent.keyboard(`{${key}}`);
    const label = key === "ArrowUp" ? "Team" : "Tenure";
    await expect
      .element(page.getByRole("menuitemradio", { name: label, exact: true }))
      .toHaveFocus();
  });

  it("wraps between groups and keeps disabled choices discoverable", async () => {
    const onValueChange = vi.fn();
    const page = await render(Component, { ...baseProps, onValueChange });
    await page.getByRole("button", { name: "Sort by" }).click();
    await userEvent.keyboard("{ArrowDown}");
    await expect
      .element(page.getByRole("menuitemradio", { name: "Level", exact: true }))
      .toHaveFocus();
    await userEvent.keyboard("{Enter}");
    expect(onValueChange).not.toHaveBeenCalled();
    await expect.element(page.getByRole("menu")).toBeVisible();
    await userEvent.keyboard("{ArrowDown}");
    await expect
      .element(page.getByRole("menuitemradio", { name: "Tenure", exact: true }))
      .toHaveFocus();
    await userEvent.keyboard("{End}{ArrowDown}");
    await expect
      .element(page.getByRole("menuitemradio", { name: "Name", exact: true }))
      .toHaveFocus();
    await userEvent.keyboard("{ArrowUp}");
    await expect
      .element(page.getByRole("menuitemradio", { name: "Team", exact: true }))
      .toHaveFocus();
    await userEvent.keyboard("{Home}");
    await expect
      .element(page.getByRole("menuitemradio", { name: "Name", exact: true }))
      .toHaveFocus();
  });

  it("supports prefix search and repeated-letter cycling", async () => {
    const page = await render(Component, baseProps);
    await page.getByRole("button", { name: "Sort by" }).click();
    await userEvent.keyboard("t");
    await expect
      .element(page.getByRole("menuitemradio", { name: "Tenure", exact: true }))
      .toHaveFocus();
    await userEvent.keyboard("t");
    await expect
      .element(page.getByRole("menuitemradio", { name: "Team", exact: true }))
      .toHaveFocus();
  });

  it.each(["{Enter}", " "])(
    "selects with %s, reports the item and restores focus",
    async (key) => {
      const onValueChange = vi.fn();
      const page = await render(Component, { ...baseProps, onValueChange });
      const trigger = page.getByRole("button", { name: "Sort by" });
      await trigger.click();
      await userEvent.keyboard("{End}");
      await userEvent.keyboard(key);
      expect(onValueChange).toHaveBeenCalledExactlyOnceWith(
        "team",
        groups[1][1],
      );
      await expect.element(trigger).toHaveTextContent("Team");
      await expect.element(trigger).toHaveAttribute("aria-expanded", "false");
      await expect.element(trigger).toHaveFocus();
    },
  );

  it("does not repeat the callback for the current choice", async () => {
    const onValueChange = vi.fn();
    const page = await render(Component, { ...baseProps, onValueChange });
    const trigger = page.getByRole("button", { name: "Sort by" });
    await trigger.click();
    await page
      .getByRole("menuitemradio", { name: "Name", exact: true })
      .click();
    expect(onValueChange).not.toHaveBeenCalled();
    await expect.element(trigger).toHaveAttribute("aria-expanded", "false");
  });

  it("does not activate a disabled item on click", async () => {
    const onValueChange = vi.fn();
    const page = await render(Component, { ...baseProps, onValueChange });
    await page.getByRole("button", { name: "Sort by" }).click();
    (
      page
        .getByRole("menuitemradio", { name: "Level", exact: true })
        .element() as HTMLButtonElement
    ).click();
    expect(onValueChange).not.toHaveBeenCalled();
    await expect.element(page.getByRole("menu")).toBeVisible();
  });

  it("closes with Escape without changing selection", async () => {
    const onValueChange = vi.fn();
    const page = await render(Component, { ...baseProps, onValueChange });
    const trigger = page.getByRole("button", { name: "Sort by" });
    await trigger.click();
    await userEvent.keyboard("{ArrowDown}{Escape}");
    await expect.element(trigger).toHaveAttribute("aria-expanded", "false");
    await expect.element(trigger).toHaveFocus();
    expect(onValueChange).not.toHaveBeenCalled();
  });

  it.each(["{Tab}", "{Shift>}{Tab}{/Shift}"])(
    "closes and leaves the control with %s",
    async (key) => {
      const page = await render(Fixture);
      const trigger = page.getByRole("button", { name: "Sort by" });
      await trigger.click();
      await userEvent.keyboard(key);
      await expect.element(trigger).toHaveAttribute("aria-expanded", "false");
      await expect
        .element(
          page.getByRole("button", {
            name: key === "{Tab}" ? "After" : "Before",
            exact: true,
          }),
        )
        .toHaveFocus();
    },
  );

  it("updates a bound consumer value through the public package export", async () => {
    const page = await render(Fixture);
    await page.getByRole("button", { name: "Sort by" }).click();
    await page
      .getByRole("menuitemradio", { name: "Tenure", exact: true })
      .click();
    await expect
      .element(page.getByRole("status", { name: "Selected field" }))
      .toHaveTextContent("tenure");
  });

  it("closes on an outside click without taking focus back", async () => {
    const page = await render(Fixture);
    const trigger = page.getByRole("button", { name: "Sort by" });
    await trigger.click();
    const after = page.getByRole("button", { name: "After", exact: true });
    await after.click();
    await expect.element(trigger).toHaveAttribute("aria-expanded", "false");
    await expect.element(after).toHaveFocus();
  });

  it("closes when the trigger becomes disabled", async () => {
    const page = await render(Component, baseProps);
    const trigger = page.getByRole("button", { name: "Sort by" });
    await trigger.click();
    await page.rerender({ disabled: true });
    await expect.element(trigger).toBeDisabled();
    await expect.element(trigger).toHaveAttribute("aria-expanded", "false");
  });

  it("closes but stays focusable when the trigger starts loading", async () => {
    const page = await render(Component, baseProps);
    const trigger = page.getByRole("button", { name: "Sort by" });
    await trigger.click();
    await expect
      .element(page.getByRole("menuitemradio", { name: "Name" }))
      .toHaveFocus();
    await page.rerender({ loading: true });
    await expect.element(trigger).toHaveAttribute("aria-disabled", "true");
    await expect.element(trigger).toHaveAttribute("aria-expanded", "false");
    await expect.element(trigger).toHaveFocus();
    // toBeDisabled also counts aria-disabled, so check the native property.
    expect((trigger.element() as HTMLButtonElement).disabled).toBe(false);
  });

  it.each(["click", "{Enter}", " ", "{ArrowDown}", "{ArrowUp}"])(
    "does not open while loading with %s",
    async (input) => {
      const page = await render(Component, { ...baseProps, loading: true });
      const trigger = page
        .getByRole("button", { name: "Sort by" })
        .element() as HTMLButtonElement;
      if (input === "click") {
        trigger.click();
      } else {
        trigger.focus();
        await userEvent.keyboard(input);
      }
      const menu = trigger.parentElement?.querySelector('[role="menu"]');
      expect(menu?.matches(":popover-open")).toBe(false);
      expect(trigger.getAttribute("aria-expanded")).toBe("false");
    },
  );

  it("honors a consumer key handler that prevents menu opening", async () => {
    const onkeydown = vi.fn((event: KeyboardEvent) => event.preventDefault());
    const page = await render(Component, { ...baseProps, onkeydown });
    const trigger = page.getByRole("button", { name: "Sort by" });
    trigger.element().focus();
    await userEvent.keyboard("{ArrowDown}");
    expect(onkeydown).toHaveBeenCalled();
    await expect.element(trigger).toHaveAttribute("aria-expanded", "false");
  });

  it("leaves modified navigation keys to the browser", async () => {
    const page = await render(Component, baseProps);
    const trigger = page.getByRole("button", { name: "Sort by" });
    for (const modifier of ["altKey", "ctrlKey", "metaKey", "shiftKey"]) {
      const event = new KeyboardEvent("keydown", {
        key: "ArrowDown",
        [modifier]: true,
        bubbles: true,
        cancelable: true,
      });
      trigger.element().dispatchEvent(event);
      expect(event.defaultPrevented).toBe(false);
    }
    await expect.element(trigger).toHaveAttribute("aria-expanded", "false");
  });

  it("reflects consumer updates and closes when choices are removed", async () => {
    const page = await render(Component, baseProps);
    const trigger = page.getByRole("button", { name: "Sort by" });
    await page.rerender({ value: "tenure" });
    await expect.element(trigger).toHaveTextContent("Tenure");
    await trigger.click();
    await expect
      .element(page.getByRole("menuitemradio", { name: "Tenure", exact: true }))
      .toHaveAttribute("aria-checked", "true");
    await page.rerender({ groups: [] });
    await expect.element(trigger).toBeDisabled();
    await expect.element(trigger).toHaveAttribute("aria-expanded", "false");
  });

  it("inherits RTL direction for both trigger and menu", async () => {
    const page = await render(Component, { ...baseProps, dir: "rtl" });
    const trigger = page.getByRole("button", { name: "Sort by" });
    const triggerElement = trigger.element() as HTMLElement;
    // Centred so either alignment fits and no flip can hide a wrong one.
    (triggerElement.parentElement as HTMLElement).style.marginLeft =
      `${(window.innerWidth - triggerElement.offsetWidth) / 2}px`;
    await trigger.click();
    const menu = page.getByRole("menu").element();
    expect(getComputedStyle(menu).direction).toBe("rtl");
    await expect
      .poll(() => menu.getBoundingClientRect().right)
      .toBeCloseTo(triggerElement.getBoundingClientRect().right, 0);
  });

  it("keeps an RTL menu inside the viewport when the trigger is near an edge", async () => {
    const page = await render(Component, { ...baseProps, dir: "rtl" });
    await page.getByRole("button", { name: "Sort by" }).click();
    const menu = page.getByRole("menu").element();
    await expect
      .poll(() => menu.getBoundingClientRect().left)
      .toBeGreaterThanOrEqual(0);
    await expect
      .poll(() => menu.getBoundingClientRect().right)
      .toBeLessThanOrEqual(window.innerWidth);
  });

  it("places the menu below the trigger as soon as it opens", async () => {
    const page = await render(Component, baseProps);
    const trigger = page.getByRole("button", { name: "Sort by" }).element();
    const root = trigger.parentElement as HTMLElement;
    root.style.margin = "100px";
    const menu = root.querySelector<HTMLElement>('[role="menu"]');
    menu?.showPopover();
    // Measured synchronously: a menu left at the origin until script runs would fail here.
    const triggerBox = trigger.getBoundingClientRect();
    const menuBox = menu?.getBoundingClientRect();
    expect(menuBox?.top).toBeGreaterThanOrEqual(triggerBox.bottom);
    expect((menuBox?.top ?? 0) - triggerBox.bottom).toBeLessThanOrEqual(8);
    expect(menuBox?.left).toBeCloseTo(triggerBox.left, 0);
  });

  it("places an RTL menu below the trigger as soon as it opens", async () => {
    const page = await render(Component, { ...baseProps, dir: "rtl" });
    const trigger = page.getByRole("button", { name: "Sort by" }).element();
    const root = trigger.parentElement as HTMLElement;
    root.style.marginLeft = `${(window.innerWidth - root.offsetWidth) / 2}px`;
    const menu = root.querySelector<HTMLElement>('[role="menu"]');
    // A capture listener measures before the component's own toggle handler runs.
    const boxes = new Promise<{ menu: DOMRect; trigger: DOMRect }>((resolve) =>
      menu?.addEventListener(
        "toggle",
        () =>
          resolve({
            menu: menu.getBoundingClientRect(),
            trigger: trigger.getBoundingClientRect(),
          }),
        { capture: true, once: true },
      ),
    );
    (trigger as HTMLButtonElement).click();
    const opened = await boxes;
    expect(opened.menu.top).toBeGreaterThanOrEqual(opened.trigger.bottom);
    expect(opened.menu.top - opened.trigger.bottom).toBeLessThanOrEqual(8);
    expect(opened.menu.right).toBeCloseTo(opened.trigger.right, 0);
  });

  it("falls back to Floating UI without CSS anchor positioning", async () => {
    const supports = vi
      .spyOn(CSS, "supports")
      .mockImplementation(
        ((property: string) =>
          !property.startsWith("position-")) as typeof CSS.supports,
      );
    try {
      const page = await render(Component, baseProps);
      const trigger = page.getByRole("button", { name: "Sort by" });
      (trigger.element().parentElement as HTMLElement).style.margin = "100px";
      await trigger.click();
      const menu = page.getByRole("menu").element() as HTMLElement;
      await expect.poll(() => menu.style.position).toBe("absolute");
      const gap = () =>
        menu.getBoundingClientRect().top -
        trigger.element().getBoundingClientRect().bottom;
      await expect.poll(gap).toBeGreaterThanOrEqual(0);
      await expect.poll(gap).toBeLessThanOrEqual(8);
      expect(menu.getBoundingClientRect().left).toBeCloseTo(
        trigger.element().getBoundingClientRect().left,
        0,
      );
    } finally {
      supports.mockRestore();
    }
  });
});
