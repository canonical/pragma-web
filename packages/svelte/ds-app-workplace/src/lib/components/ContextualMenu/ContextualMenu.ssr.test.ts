import { render } from "@canonical/svelte-ssr-test";
import { createRawSnippet } from "svelte";
import { describe, expect, it } from "vitest";
import Component from "./ContextualMenu.svelte";
import type { ContextualMenuEntry } from "./types.js";

const reportActions = createRawSnippet(() => ({
  render: () => "<span>Report actions</span>",
}));
const anyIcon = createRawSnippet(() => ({
  render: () => '<svg aria-hidden="true"></svg>',
}));

const items = [
  { type: "action", key: "edit", label: "Edit" },
  {
    type: "submenu",
    key: "export",
    label: "Export",
    items: [{ type: "action", key: "csv", label: "CSV" }],
  },
  { type: "submenu", key: "share", label: "Share", items: [] },
  { type: "separator", key: "divider" },
  { type: "action", key: "archive", label: "Archive", disabled: true },
] satisfies ContextualMenuEntry[];

describe("ContextualMenu SSR", () => {
  it("renders a named trigger and associates it with a closed popover", () => {
    const page = render(Component, {
      props: { children: reportActions, items, onSelect: () => {} },
    });
    const trigger = page.getByRole("button", { name: "Report actions" });
    const [menu] = page.getAllByRole("menu", { hidden: true });

    expect(trigger.getAttribute("type")).toBe("button");
    expect(trigger.getAttribute("aria-haspopup")).toBe("menu");
    expect(trigger.getAttribute("aria-expanded")).toBe("false");
    expect(trigger.getAttribute("aria-controls")).toBe(menu.id);
    expect(trigger.getAttribute("popovertarget")).toBe(menu.id);
    expect(menu.getAttribute("popover")).toBe("auto");
    expect(menu.getAttribute("aria-labelledby")).toBe(trigger.id);
  });

  it("pairs each menu with a distinct trigger anchor before hydration", () => {
    const page = render(Component, {
      props: {
        children: reportActions,
        items,
        style: "color: red",
        onSelect: () => {},
      },
    });
    const trigger = page.getByRole("button", { name: "Report actions" });
    const menus = page.getAllByRole("menu", { hidden: true });
    const anchors = new Set<string>();

    expect(trigger.getAttribute("style")).toContain("color: red");
    for (const menu of menus) {
      const button = menu.ownerDocument.getElementById(
        menu.getAttribute("aria-labelledby") ?? "",
      );
      const anchor = button
        ?.getAttribute("style")
        ?.match(/anchor-name:\s*(--[\w-]+)/)?.[1];
      if (!anchor) throw new Error(`Missing anchor for ${menu.id}`);
      expect(menu.getAttribute("style")).toContain(
        `position-anchor: ${anchor}`,
      );
      anchors.add(anchor);
    }
    expect(anchors.size).toBe(menus.length);
  });

  it("names the menu with label instead of the trigger", () => {
    const page = render(Component, {
      props: {
        children: reportActions,
        label: "Report commands",
        items,
        onSelect: () => {},
      },
    });
    const [menu] = page.getAllByRole("menu", { hidden: true });

    expect(menu.getAttribute("aria-label")).toBe("Report commands");
    expect(menu.hasAttribute("aria-labelledby")).toBe(false);
  });

  it("renders an icon-only trigger named by aria-label", () => {
    const page = render(Component, {
      props: {
        icon: anyIcon,
        "aria-label": "Report actions",
        items,
        onSelect: () => {},
      },
    });
    const trigger = page.getByRole("button", { name: "Report actions" });

    expect(trigger.querySelector(".icon svg")).not.toBeNull();
    expect(trigger.querySelector(".label")).toBeNull();
  });

  it("renders actions, submenus and separators as menu entries", () => {
    const page = render(Component, {
      props: { children: reportActions, items, onSelect: () => {} },
    });
    const entries = page.getAllByRole("menuitem", { hidden: true });

    expect(entries.map((entry) => entry.textContent?.trim())).toEqual([
      "Edit",
      "Export",
      "CSV",
      "Share",
      "Archive",
    ]);
    expect(page.getAllByRole("separator", { hidden: true })).toHaveLength(1);
    expect(page.getAllByRole("menu", { hidden: true })[1].id).toBe(
      entries[1].getAttribute("aria-controls"),
    );
    expect(
      entries.every((entry) => entry.getAttribute("tabindex") === "-1"),
    ).toBe(true);
  });

  it("marks disabled actions and submenus without actions as disabled", () => {
    const page = render(Component, {
      props: { children: reportActions, items, onSelect: () => {} },
    });
    const disabled = page
      .getAllByRole("menuitem", { hidden: true })
      .filter((entry) => entry.getAttribute("aria-disabled") === "true");

    expect(disabled.map((entry) => entry.textContent?.trim())).toEqual([
      "Share",
      "Archive",
    ]);
  });

  it("disables the trigger when there is no action to offer", () => {
    const page = render(Component, {
      props: {
        children: reportActions,
        items: [{ type: "separator", key: "divider" }],
        onSelect: () => {},
      },
    });

    expect(
      page
        .getByRole("button", { name: "Report actions" })
        .hasAttribute("disabled"),
    ).toBe(true);
  });

  it("treats submenus that only hold empty branches as having no action", () => {
    const emptyBranch = {
      type: "submenu",
      key: "share",
      label: "Share",
      items: [{ type: "submenu", key: "more", label: "More", items: [] }],
    } satisfies ContextualMenuEntry;
    const onlyEmpty = render(Component, {
      props: {
        children: reportActions,
        items: [emptyBranch],
        onSelect: () => {},
      },
    });
    const withAction = render(Component, {
      props: {
        children: reportActions,
        items: [{ type: "action", key: "edit", label: "Edit" }, emptyBranch],
        onSelect: () => {},
      },
    });
    const share = withAction
      .getAllByRole("menuitem", { hidden: true })
      .find((entry) => entry.textContent?.trim() === "Share");

    expect(
      onlyEmpty
        .getByRole("button", { name: "Report actions" })
        .hasAttribute("disabled"),
    ).toBe(true);
    expect(share?.getAttribute("aria-disabled")).toBe("true");
  });

  it("forwards native attributes and classes to the trigger", () => {
    const page = render(Component, {
      props: {
        children: reportActions,
        items,
        onSelect: () => {},
        id: "report-actions",
        class: "custom",
        title: "More",
      },
    });
    const trigger = page.getByRole("button", { name: "Report actions" });

    expect(trigger.id).toBe("report-actions");
    expect(trigger.classList.contains("custom")).toBe(true);
    expect(trigger.getAttribute("title")).toBe("More");
  });
});
