import { createRawSnippet } from "svelte";
import { describe, expect, it, onTestFinished, vi } from "vitest";
import { userEvent } from "vitest/browser";
import { render } from "vitest-browser-svelte";
import Component from "./ContextualMenu.svelte";
import Fixture from "./test.fixtures.svelte";
import type { ContextualMenuEntry } from "./types.js";

const reportActions = createRawSnippet(() => ({
  render: () => "<span>Report actions</span>",
}));

const items = [
  { type: "action", key: "edit", label: "Edit" },
  {
    type: "submenu",
    key: "export",
    label: "Export",
    items: [
      { type: "action", key: "csv", label: "CSV" },
      {
        type: "submenu",
        key: "pdf",
        label: "PDF options",
        items: [{ type: "action", key: "summary", label: "Summary" }],
      },
    ],
  },
  { type: "separator", key: "separator" },
  { type: "action", key: "archive", label: "Archive", disabled: true },
] satisfies ContextualMenuEntry[];

describe("ContextualMenu", () => {
  it("fills the menu width with each action and submenu trigger", async () => {
    const page = await render(Component, {
      children: reportActions,
      items,
      onSelect: vi.fn(),
    });

    await page.getByRole("button", { name: "Report actions" }).click();
    const submenu = page.getByRole("menuitem", { name: "Export" });
    await submenu.hover();

    for (const name of ["Edit", "Export", "CSV", "PDF options"]) {
      const item = page.getByRole("menuitem", { name });
      await expect.element(item).toBeVisible();
      const row = item.element();
      const surface = row.closest('[role="menu"]');
      if (!surface) throw new Error("Missing menu surface");
      const rowBounds = row.getBoundingClientRect();
      const surfaceBounds = surface.getBoundingClientRect();
      const { borderLeftWidth, borderRightWidth } = getComputedStyle(surface);

      expect(rowBounds.left).toBeCloseTo(
        surfaceBounds.left + Number.parseFloat(borderLeftWidth),
      );
      expect(rowBounds.right).toBeCloseTo(
        surfaceBounds.right - Number.parseFloat(borderRightWidth),
      );
    }
  });

  it("keeps focus in place on hover and switches between submenu branches", async () => {
    const page = await render(Component, {
      children: reportActions,
      items: [
        ...items,
        {
          type: "submenu",
          key: "share",
          label: "Share",
          items: [{ type: "action", key: "copy", label: "Copy link" }],
        },
      ],
      onSelect: vi.fn(),
    });
    const edit = page.getByRole("menuitem", { name: "Edit" });
    const submenu = page.getByRole("menuitem", { name: "Export" });
    const pdf = page.getByRole("menuitem", { name: "PDF options" });
    const summary = page.getByRole("menuitem", { name: "Summary" });

    await page.getByRole("button", { name: "Report actions" }).click();
    await expect.element(edit).toHaveFocus();
    await submenu.hover();
    await expect.element(pdf).toBeVisible();
    await expect.element(edit).toHaveFocus();
    await submenu.unhover();
    await pdf.hover();
    await expect.element(summary).toBeVisible();
    await summary.hover();
    await expect.element(edit).toHaveFocus();

    await page.getByRole("menuitem", { name: "Share" }).hover();
    await expect
      .element(page.getByRole("menuitem", { name: "Copy link" }))
      .toBeVisible();
    await expect.element(submenu).toHaveAttribute("aria-expanded", "false");
    await expect.element(edit).toHaveFocus();

    await edit.hover();
    await expect
      .element(page.getByRole("menuitem", { name: "Share" }))
      .toHaveAttribute("aria-expanded", "false");
  });

  it("activates a hovered submenu on click and closes when focus moves outside", async () => {
    const page = await render(Fixture, {
      children: reportActions,
      items,
      onSelect: vi.fn(),
    });
    const trigger = page.getByRole("button", { name: "Report actions" });
    const submenu = page.getByRole("menuitem", { name: "Export" });
    const outside = page.getByRole("button", { name: "After menu" });

    await trigger.click();
    await expect
      .element(page.getByRole("menuitem", { name: "Edit" }))
      .toHaveFocus();
    await submenu.hover();
    await expect.element(submenu).toHaveAttribute("aria-expanded", "true");
    await submenu.click();
    await expect
      .element(page.getByRole("menuitem", { name: "CSV" }))
      .toHaveFocus();

    const outsideButton = outside.element();
    if (!(outsideButton instanceof HTMLElement))
      throw new Error("Missing outside button");
    outsideButton.focus();
    await expect.element(trigger).toHaveAttribute("aria-expanded", "false");
    await expect.element(outside).toHaveFocus();
  });

  it("uses logical submenu arrows in RTL and Tab leaves the whole menu", async () => {
    const page = await render(Fixture, {
      children: reportActions,
      items,
      onSelect: vi.fn(),
    });
    const trigger = page.getByRole("button", { name: "Report actions" });
    const submenu = page.getByRole("menuitem", { name: "Export" });
    const csv = page.getByRole("menuitem", { name: "CSV" });

    await trigger.click();
    await expect
      .element(page.getByRole("menuitem", { name: "Edit" }))
      .toHaveFocus();
    await userEvent.keyboard("{ArrowDown}{ArrowLeft}");
    await expect.element(csv).toHaveFocus();
    await userEvent.keyboard("{ArrowRight}");
    await expect.element(submenu).toHaveFocus();
    await userEvent.keyboard("{ArrowLeft}");
    await expect.element(csv).toHaveFocus();
    await userEvent.keyboard("{Tab}");
    await expect
      .element(page.getByRole("button", { name: "After menu" }))
      .toHaveFocus();
    await expect.element(trigger).toHaveAttribute("aria-expanded", "false");
  });

  it.each([
    ["ltr", "right"],
    ["rtl", "left"],
  ] as const)(
    "opens the menu and submenus toward the reading direction in %s",
    async (dir, side) => {
      document.documentElement.dir = dir;
      onTestFinished(() => document.documentElement.removeAttribute("dir"));
      const page = await render(Component, {
        children: reportActions,
        items,
        onSelect: vi.fn(),
      });
      const trigger = page.getByRole("button", { name: "Report actions" });
      const submenu = page.getByRole("menuitem", { name: "Export" });
      const csv = page.getByRole("menuitem", { name: "CSV" });

      await trigger.click();
      await userEvent.keyboard("{ArrowDown}");
      await userEvent.keyboard(
        side === "right" ? "{ArrowRight}" : "{ArrowLeft}",
      );
      await expect.element(csv).toHaveFocus();

      const box = (element: Element | null) => {
        if (!element) throw new Error("Missing element");
        return element.getBoundingClientRect();
      };
      await expect
        .poll(() => {
          const button = box(trigger.element());
          const root = box(submenu.element().closest('[role="menu"]'));
          const parent = box(submenu.element());
          const child = box(csv.element().closest('[role="menu"]'));
          return {
            rootBelowTrigger: root.top >= button.bottom,
            rootStartsAtTrigger:
              side === "right"
                ? Math.abs(root.left - button.left) < 1
                : Math.abs(root.right - button.right) < 1,
            submenuBesideItem:
              side === "right"
                ? child.left >= parent.right - 1
                : child.right <= parent.left + 1,
          };
        })
        .toEqual({
          rootBelowTrigger: true,
          rootStartsAtTrigger: true,
          submenuBesideItem: true,
        });
    },
  );

  it("keeps a tall submenu on screen near the bottom edge", async () => {
    const page = await render(Component, {
      children: reportActions,
      style: "position: fixed; bottom: 8px; left: 64px",
      items: [
        {
          type: "submenu",
          key: "export",
          label: "Export",
          items: Array.from({ length: 6 }, (_, index) => ({
            type: "action" as const,
            key: `format-${index}`,
            label: `Format ${index}`,
          })),
        },
      ],
      onSelect: vi.fn(),
    });
    const trigger = page.getByRole("button", { name: "Report actions" });
    const parent = page.getByRole("menuitem", { name: "Export" });
    const child = page.getByRole("menu", { name: "Export" });

    await trigger.click();
    await expect.element(parent).toHaveFocus();
    await userEvent.keyboard("{ArrowRight}");
    await expect.element(child).toBeVisible();
    await expect
      .poll(() => {
        const button = trigger.element().getBoundingClientRect();
        const row = parent.element().getBoundingClientRect();
        const menu = child.element().getBoundingClientRect();
        return {
          anchored:
            Math.abs(row.left - button.left) < 2 && row.bottom <= button.top,
          above: menu.top < row.top && Math.abs(menu.bottom - row.bottom) < 1,
          visible: menu.top >= 0 && menu.bottom <= window.innerHeight,
        };
      })
      .toEqual({ anchored: true, above: true, visible: true });
  });

  it("activates an action each time and returns focus to the trigger", async () => {
    const onSelect = vi.fn();
    const page = await render(Component, {
      children: reportActions,
      items,
      onSelect,
    });
    const trigger = page.getByRole("button", { name: "Report actions" });
    const edit = page.getByRole("menuitem", { name: "Edit" });

    await trigger.click();
    await expect.element(edit).toHaveFocus();
    await expect.element(edit).not.toHaveAttribute("aria-checked");
    await userEvent.keyboard("{Enter}");
    await expect.element(trigger).toHaveFocus();
    await expect.element(trigger).toHaveAttribute("aria-expanded", "false");
    await userEvent.keyboard("{ArrowDown}");
    await expect.element(edit).toHaveFocus();
    await userEvent.keyboard("{Enter}");
    await expect.poll(() => onSelect).toHaveBeenCalledTimes(2);
    expect(onSelect).toHaveBeenLastCalledWith(items[0]);
  });

  it("opens a submenu with the arrow key, returns one level on Escape, and activates a nested action", async () => {
    const onSelect = vi.fn();
    const page = await render(Component, {
      children: reportActions,
      items,
      onSelect,
    });
    const trigger = page.getByRole("button", { name: "Report actions" });
    const edit = page.getByRole("menuitem", { name: "Edit" });
    const submenu = page.getByRole("menuitem", { name: "Export" });
    const csv = page.getByRole("menuitem", { name: "CSV" });

    await trigger.click();
    await expect.element(edit).toHaveFocus();
    await userEvent.keyboard("{ArrowDown}{ArrowRight}");
    await expect.element(csv).toHaveFocus();
    await expect.element(submenu).toHaveAttribute("aria-expanded", "true");
    expect(onSelect).not.toHaveBeenCalled();
    await userEvent.keyboard("{Escape}");
    await expect.element(submenu).toHaveFocus();
    await expect.element(submenu).toHaveAttribute("aria-expanded", "false");
    await userEvent.keyboard("{ArrowRight}");
    await expect.element(csv).toHaveFocus();
    await userEvent.keyboard("{Enter}");
    await expect.element(trigger).toHaveFocus();
    await expect.element(trigger).toHaveAttribute("aria-expanded", "false");
    expect(onSelect).toHaveBeenCalledWith({
      type: "action",
      key: "csv",
      label: "CSV",
    });
  });

  it("makes disabled actions discoverable without activating them", async () => {
    const onSelect = vi.fn();
    const page = await render(Component, {
      children: reportActions,
      items,
      onSelect,
    });
    const trigger = page.getByRole("button", { name: "Report actions" });
    const archive = page.getByRole("menuitem", { name: "Archive" });

    await trigger.click();
    await expect.element(page.getByRole("separator")).toBeVisible();
    await userEvent.keyboard("{End}");
    await expect.element(archive).toHaveFocus();
    await expect.element(archive).toBeDisabled();
    await userEvent.keyboard("{Enter}");
    expect(onSelect).not.toHaveBeenCalled();
    await expect.element(trigger).toHaveAttribute("aria-expanded", "true");
    await userEvent.keyboard("{Escape}");
    await expect.element(trigger).toHaveFocus();
  });

  it("uses the last item when opened with ArrowUp and wraps on ArrowDown", async () => {
    const page = await render(Component, {
      children: reportActions,
      items,
      onSelect: vi.fn(),
    });
    const trigger = page.getByRole("button", { name: "Report actions" });
    (trigger.element() as HTMLButtonElement).focus();
    await userEvent.keyboard("{ArrowUp}");
    await expect
      .element(page.getByRole("menuitem", { name: "Archive" }))
      .toHaveFocus();
    await userEvent.keyboard("{ArrowDown}");
    await expect
      .element(page.getByRole("menuitem", { name: "Edit" }))
      .toHaveFocus();
    await userEvent.keyboard("ex");
    await expect
      .element(page.getByRole("menuitem", { name: "Export" }))
      .toHaveFocus();
  });
});
