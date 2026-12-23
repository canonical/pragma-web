import { createRawSnippet, flushSync } from "svelte";
import { describe, expect, it, vi } from "vitest";
import { render } from "vitest-browser-svelte";
import { expectNoAxeViolations } from "../../../testing/index.js";
import { ComboboxPopover, getComboboxOptionId } from "./index.js";
import type { ComboboxItem } from "./types.js";

const flatItems: ComboboxItem[] = [
  { value: "alpha", label: "Alpha", count: 5 },
  { value: "beta", label: "Beta", count: 12 },
  { value: "gamma", label: "Gamma", disabled: true, count: 1 },
];

const groupedItems: ComboboxItem[] = [
  {
    id: "group-1",
    label: "Group 1",
    defaultExpanded: false,
    options: [
      { value: "g1-1", label: "One A", count: 4 },
      { value: "g1-2", label: "One B", count: 6 },
    ],
  },
  {
    id: "group-2",
    label: "Group 2",
    defaultExpanded: true,
    options: [
      { value: "g2-1", label: "Two A", count: 20 },
      { value: "g2-2", label: "Two B", count: 10 },
      { value: "g2-3", label: "Two C", disabled: true, count: 2 },
    ],
  },
  {
    id: "group-3",
    label: "Group 3",
    selectable: false,
    count: 99,
    options: [{ value: "g3-1", label: "Three A" }],
  },
  {
    id: "group-4",
    label: "Disabled Group",
    disabled: true,
    defaultExpanded: true,
    options: [{ value: "g4-1", label: "Four A" }],
  },
  { value: "standalone", label: "Standalone" },
];

describe("ComboboxPopover", () => {
  describe("flat list rendering and selection", () => {
    it("renders flat options in a listbox with single-select behavior", async () => {
      const onselectedvalueschange = vi.fn();
      const onoptionselect = vi.fn();
      const page = await render(ComboboxPopover, {
        items: flatItems,
        listId: "flat-list",
        listLabel: "Letters",
        class: "custom-class",
        selectedValues: ["alpha"],
        onselectedvalueschange,
        onoptionselect,
      });

      const root = page.container.querySelector(".ds.combobox-popover");
      expect(root).not.toBeNull();
      expect(root?.classList.contains("custom-class")).toBe(true);

      const listbox = page.container.querySelector('[role="listbox"]');
      expect(listbox?.id).toBe("flat-list");
      expect(listbox?.getAttribute("aria-label")).toBe("Letters");
      expect(listbox?.hasAttribute("aria-multiselectable")).toBe(false);

      const options = [...page.container.querySelectorAll('[role="option"]')];
      expect(options).toHaveLength(3);
      expect(options[0].getAttribute("aria-selected")).toBe("true");
      expect(options[1].getAttribute("aria-selected")).toBe("false");
      expect(options[2].getAttribute("aria-disabled")).toBe("true");

      // MouseDown prevents focus steal from host combobox input.
      const mousedown = new MouseEvent("mousedown", {
        bubbles: true,
        cancelable: true,
      });
      options[1].dispatchEvent(mousedown);
      expect(mousedown.defaultPrevented).toBe(true);

      // Clicking an enabled option selects it and invokes callbacks.
      (options[1] as HTMLElement).click();
      flushSync();
      expect(onoptionselect).toHaveBeenCalledWith(flatItems[1]);
      expect(onselectedvalueschange).toHaveBeenCalledWith(["beta"]);

      // Clicking a disabled option is a no-op.
      (options[2] as HTMLElement).click();
      flushSync();
      expect(onoptionselect).toHaveBeenCalledTimes(1);
    });

    it("supports multi-select checkboxes and aria-labelledby on the listbox", async () => {
      const onselectedvalueschange = vi.fn();
      const page = await render(ComboboxPopover, {
        items: flatItems,
        multiple: true,
        listLabelledBy: "external-heading",
        selectedValues: ["alpha"],
        onselectedvalueschange,
      });

      const listbox = page.container.querySelector('[role="listbox"]');
      expect(listbox?.getAttribute("aria-labelledby")).toBe("external-heading");
      expect(listbox?.hasAttribute("aria-label")).toBe(false);
      expect(listbox?.getAttribute("aria-multiselectable")).toBe("true");

      const options = [...page.container.querySelectorAll('[role="option"]')];
      expect(options[0].querySelector(".checkbox .ds.icon")).not.toBeNull();
      expect(options[1].querySelector(".checkbox .ds.icon")).toBeNull();

      (options[1] as HTMLElement).click();
      flushSync();
      expect(onselectedvalueschange).toHaveBeenLastCalledWith([
        "alpha",
        "beta",
      ]);

      (options[0] as HTMLElement).click();
      flushSync();
      expect(onselectedvalueschange).toHaveBeenLastCalledWith(["beta"]);
    });

    it("hides inline popover when open is false and syncs native popover API", async () => {
      const inlinePage = await render(ComboboxPopover, {
        items: flatItems,
        open: false,
      });
      const inlineRoot = inlinePage.container.querySelector(
        ".ds.combobox-popover",
      ) as HTMLElement;
      expect(inlineRoot.hasAttribute("hidden")).toBe(true);
      expect(getComputedStyle(inlineRoot).display).toBe("none");

      await inlinePage.rerender({
        items: flatItems,
        open: true,
      });
      expect(inlineRoot.hasAttribute("hidden")).toBe(false);
      expect(getComputedStyle(inlineRoot).display).toBe("flex");

      const popoverPage = await render(ComboboxPopover, {
        items: flatItems,
        popover: "manual",
        open: false,
      });
      const pop = popoverPage.container.querySelector(
        ".ds.combobox-popover",
      ) as HTMLElement;
      expect(pop.matches(":popover-open")).toBe(false);

      await popoverPage.rerender({
        items: flatItems,
        popover: "manual",
        open: true,
      });
      expect(pop.matches(":popover-open")).toBe(true);

      // Re-rendering while already open keeps popover open without throwing.
      await popoverPage.rerender({
        items: flatItems,
        popover: "manual",
        open: true,
        class: "still-open",
      });
      expect(pop.matches(":popover-open")).toBe(true);

      await popoverPage.rerender({
        items: flatItems,
        popover: "manual",
        open: false,
      });
      expect(pop.matches(":popover-open")).toBe(false);

      // Guard against environments where showPopover throws.
      const originalShowPopover = pop.showPopover;
      pop.showPopover = () => {
        throw new Error("Unsupported");
      };
      await popoverPage.rerender({
        items: flatItems,
        popover: "manual",
        open: true,
      });
      expect(pop.matches(":popover-open")).toBe(false);
      pop.showPopover = originalShowPopover;
    });
  });

  describe("category groups, badges, and tri-state checkboxes", () => {
    it("renders collapsible groups, tri-state checkboxes, non-selectable groups, and badges", async () => {
      const onselectedvalueschange = vi.fn();
      const page = await render(ComboboxPopover, {
        items: groupedItems,
        multiple: true,
        showGroupCounts: true,
        selectedValues: ["g2-1"],
        onselectedvalueschange,
      });

      // Group 1 starts collapsed; clicking toggle expands it.
      const expandBtn = page.container.querySelector(
        'button[aria-label="Expand Group 1"]',
      ) as HTMLButtonElement;
      expect(expandBtn.getAttribute("aria-expanded")).toBe("false");
      expandBtn.click();
      flushSync();
      expect(
        page.container.querySelector('button[aria-label="Collapse Group 1"]'),
      ).not.toBeNull();
      expect(page.container.textContent).toContain("One A");

      // Group 2 is indeterminate (1 of 2 enabled selected) with badge "1".
      const g2Checkbox = page.container.querySelector(
        'input[aria-label="Select all in Group 2"]',
      ) as HTMLInputElement;
      expect(g2Checkbox.indeterminate).toBe(true);
      expect(g2Checkbox.checked).toBe(false);

      const badges = [...page.container.querySelectorAll(".ds.badge")].map(
        (el) => el.textContent?.trim(),
      );
      expect(badges).toEqual(["1", "99"]);

      // Clicking Group 2 checkbox selects all enabled options in Group 2 -> checked state.
      g2Checkbox.click();
      flushSync();
      expect(onselectedvalueschange).toHaveBeenCalledWith(["g2-1", "g2-2"]);
      expect(g2Checkbox.checked).toBe(true);
      expect(g2Checkbox.indeterminate).toBe(false);

      // Clicking again unchecks Group 2.
      g2Checkbox.click();
      flushSync();
      expect(onselectedvalueschange).toHaveBeenLastCalledWith([]);
      expect(g2Checkbox.checked).toBe(false);

      // Non-selectable Group 3 toggles via full-row header button.
      const g3Header = page.container.querySelector(
        "button.group-header-button",
      ) as HTMLButtonElement;
      expect(g3Header.getAttribute("aria-expanded")).toBe("true");
      g3Header.click();
      flushSync();
      expect(g3Header.getAttribute("aria-expanded")).toBe("false");

      // Disabled Group 4 disables its toggle, checkbox, and options.
      const g4Checkbox = page.container.querySelector(
        'input[aria-label="Select all in Disabled Group"]',
      ) as HTMLInputElement;
      expect(g4Checkbox.disabled).toBe(true);
    });

    it("renders single-select grouped items without checkboxes and highlights active group headers", async () => {
      const page = await render(ComboboxPopover, {
        items: groupedItems,
        multiple: false,
        selectedValues: ["g3-1"],
      });

      expect(page.container.querySelector('input[type="checkbox"]')).toBeNull();
      const groupListboxes = [
        ...page.container.querySelectorAll('[role="listbox"]'),
      ];
      expect(
        groupListboxes.every((el) => !el.hasAttribute("aria-multiselectable")),
      ).toBe(true);
      expect(
        page.container.querySelector(".group-header-button .label.selected")
          ?.textContent,
      ).toContain("Group 3");
    });
  });

  describe("search, keyboard navigation, and empty state", () => {
    it("filters flat options, navigates via ArrowDown/ArrowUp/Home/End/Enter/Escape, and clears search", async () => {
      const onsearchchange = vi.fn();
      const onhighlightchange = vi.fn();
      const onselectedvalueschange = vi.fn();
      const page = await render(ComboboxPopover, {
        items: flatItems,
        listId: "kb-list",
        multiple: true,
        showSearch: true,
        onsearchchange,
        onhighlightchange,
        onselectedvalueschange,
      });

      const search = page.container.querySelector(
        'input[type="search"]',
      ) as HTMLInputElement;
      expect(search.getAttribute("role")).toBe("combobox");
      expect(search.getAttribute("aria-controls")).toBe("kb-list");
      expect(search.getAttribute("aria-expanded")).toBe("true");

      // ArrowDown wraps: -1 -> alpha -> beta -> alpha.
      search.dispatchEvent(
        new KeyboardEvent("keydown", { key: "ArrowDown", bubbles: true }),
      );
      flushSync();
      expect(search.getAttribute("aria-activedescendant")).toBe(
        getComboboxOptionId("kb-list", "alpha"),
      );
      expect(onhighlightchange).toHaveBeenLastCalledWith("alpha");

      search.dispatchEvent(
        new KeyboardEvent("keydown", { key: "ArrowDown", bubbles: true }),
      );
      flushSync();
      expect(search.getAttribute("aria-activedescendant")).toBe(
        getComboboxOptionId("kb-list", "beta"),
      );

      search.dispatchEvent(
        new KeyboardEvent("keydown", { key: "ArrowDown", bubbles: true }),
      );
      flushSync();
      expect(search.getAttribute("aria-activedescendant")).toBe(
        getComboboxOptionId("kb-list", "alpha"),
      );

      // ArrowUp wraps: alpha -> beta -> alpha.
      search.dispatchEvent(
        new KeyboardEvent("keydown", { key: "ArrowUp", bubbles: true }),
      );
      flushSync();
      expect(search.getAttribute("aria-activedescendant")).toBe(
        getComboboxOptionId("kb-list", "beta"),
      );

      search.dispatchEvent(
        new KeyboardEvent("keydown", { key: "ArrowUp", bubbles: true }),
      );
      flushSync();
      expect(search.getAttribute("aria-activedescendant")).toBe(
        getComboboxOptionId("kb-list", "alpha"),
      );

      // End & Home jump to bounds.
      search.dispatchEvent(
        new KeyboardEvent("keydown", { key: "End", bubbles: true }),
      );
      flushSync();
      expect(search.getAttribute("aria-activedescendant")).toBe(
        getComboboxOptionId("kb-list", "beta"),
      );

      search.dispatchEvent(
        new KeyboardEvent("keydown", { key: "Home", bubbles: true }),
      );
      flushSync();
      expect(search.getAttribute("aria-activedescendant")).toBe(
        getComboboxOptionId("kb-list", "alpha"),
      );

      // Enter activates highlighted option.
      search.dispatchEvent(
        new KeyboardEvent("keydown", { key: "Enter", bubbles: true }),
      );
      flushSync();
      expect(onselectedvalueschange).toHaveBeenCalledWith(["alpha"]);

      // Typing filters options and clears highlight.
      search.value = "bet";
      search.dispatchEvent(new Event("input", { bubbles: true }));
      flushSync();
      expect(onsearchchange).toHaveBeenCalledWith("bet");
      expect(page.container.querySelectorAll('[role="option"]')).toHaveLength(
        1,
      );

      // Escape with non-empty query clears search when options match.
      search.dispatchEvent(
        new KeyboardEvent("keydown", { key: "Escape", bubbles: true }),
      );
      flushSync();
      expect(search.value).toBe("");
      expect(onsearchchange).toHaveBeenLastCalledWith("");

      // Typing a non-matching query shows empty state; Escape clears it.
      search.value = "zzz";
      search.dispatchEvent(new Event("input", { bubbles: true }));
      flushSync();
      const status = page.container.querySelector('[role="status"]');
      expect(status?.textContent?.trim()).toBe("No matching options");
      expect(search.hasAttribute("aria-controls")).toBe(false);

      // Non-Escape key when empty is a no-op.
      search.dispatchEvent(
        new KeyboardEvent("keydown", { key: "ArrowDown", bubbles: true }),
      );
      flushSync();
      expect(search.value).toBe("zzz");

      search.dispatchEvent(
        new KeyboardEvent("keydown", { key: "Escape", bubbles: true }),
      );
      flushSync();
      expect(search.value).toBe("");
      expect(page.container.querySelectorAll('[role="option"]')).toHaveLength(
        3,
      );

      // Unhandled key (e.g. Tab) when options present does nothing.
      search.dispatchEvent(
        new KeyboardEvent("keydown", { key: "Tab", bubbles: true }),
      );
      flushSync();
    });

    it("auto-expands matching collapsed groups when searching grouped items and supports custom empty states", async () => {
      const groupedPage = await render(ComboboxPopover, {
        items: groupedItems,
        multiple: true,
        showSearch: true,
      });

      const search = groupedPage.container.querySelector(
        'input[type="search"]',
      ) as HTMLInputElement;
      expect(search.hasAttribute("role")).toBe(false);

      search.value = "One A";
      search.dispatchEvent(new Event("input", { bubbles: true }));
      flushSync();
      expect(groupedPage.container.textContent).toContain("One A");

      const stringEmptyPage = await render(ComboboxPopover, {
        items: [],
        emptyState: "Custom empty text",
      });
      expect(
        stringEmptyPage.container
          .querySelector('[role="status"]')
          ?.textContent?.trim(),
      ).toBe("Custom empty text");

      const snippetEmptyPage = await render(ComboboxPopover, {
        items: [],
        emptyState: createRawSnippet(() => ({
          render: () => "<p>Snippet empty</p>",
        })),
      });
      expect(
        snippetEmptyPage.container
          .querySelector('[role="status"]')
          ?.textContent?.trim(),
      ).toBe("Snippet empty");

      // Empty group with showSearch omits aria-controls on the grouped search input.
      const emptyGroupPage = await render(ComboboxPopover, {
        items: [{ id: "empty-g", label: "Empty", options: [] }],
        showSearch: true,
      });
      const emptyGroupSearch = emptyGroupPage.container.querySelector(
        'input[type="search"]',
      ) as HTMLInputElement;
      expect(emptyGroupSearch.hasAttribute("aria-controls")).toBe(false);
    });
  });

  describe("footer actions", () => {
    it("hides Select all in single-select mode while keeping Clear available", async () => {
      const onselectedvalueschange = vi.fn();
      const page = await render(ComboboxPopover, {
        items: flatItems,
        multiple: false,
        showFooter: true,
        selectedValues: ["alpha"],
        onselectedvalueschange,
      });

      const buttons = [
        ...page.container.querySelectorAll<HTMLButtonElement>(
          ".footer .action",
        ),
      ];
      expect(buttons.map((btn) => btn.textContent?.trim())).toEqual(["Clear"]);
      buttons[0].click();
      flushSync();
      expect(onselectedvalueschange).toHaveBeenCalledWith([]);
    });

    it("supports Select all, Clear (preserving disabled pre-selections), and Reset", async () => {
      const onselectedvalueschange = vi.fn();
      const onreset = vi.fn();
      const page = await render(ComboboxPopover, {
        items: flatItems,
        multiple: true,
        showFooter: true,
        selectedValues: ["alpha", "gamma"],
        initialSelectedValues: ["alpha", "gamma"],
        onselectedvalueschange,
        onreset,
      });

      const buttons = [
        ...page.container.querySelectorAll<HTMLButtonElement>(
          ".footer .action",
        ),
      ];
      const [selectAllBtn, clearBtn, resetBtn] = buttons;

      expect(selectAllBtn.disabled).toBe(false);
      expect(clearBtn.disabled).toBe(false);
      expect(resetBtn.disabled).toBe(true);

      // Select all adds beta (all enabled selected -> Select all disables, Reset enables).
      selectAllBtn.click();
      flushSync();
      expect(onselectedvalueschange).toHaveBeenLastCalledWith([
        "alpha",
        "gamma",
        "beta",
      ]);
      expect(selectAllBtn.disabled).toBe(true);
      expect(resetBtn.disabled).toBe(false);

      // Clear removes alpha & beta while keeping disabled gamma -> Clear disables.
      clearBtn.click();
      flushSync();
      expect(onselectedvalueschange).toHaveBeenLastCalledWith(["gamma"]);
      expect(clearBtn.disabled).toBe(true);

      // Reset restores initialSelectedValues and calls onreset.
      resetBtn.click();
      flushSync();
      expect(onselectedvalueschange).toHaveBeenLastCalledWith([
        "alpha",
        "gamma",
      ]);
      expect(onreset).toHaveBeenCalledTimes(1);
      expect(resetBtn.disabled).toBe(true);

      // Reset callback without initialSelectedValues still renders enabled Reset.
      const callbackOnlyReset = vi.fn();
      const resetOnlyPage = await render(ComboboxPopover, {
        items: flatItems,
        multiple: true,
        showFooter: true,
        onreset: callbackOnlyReset,
      });
      const resetOnlyBtn = [
        ...resetOnlyPage.container.querySelectorAll<HTMLButtonElement>(
          ".footer .action",
        ),
      ].find((btn) => btn.textContent?.trim() === "Reset") as HTMLButtonElement;
      expect(resetOnlyBtn.disabled).toBe(false);
      resetOnlyBtn.click();
      flushSync();
      expect(callbackOnlyReset).toHaveBeenCalledTimes(1);
    });
  });

  describe("accessibility checks", () => {
    it("has no axe violations across flat, multi-select, grouped, disabled, and empty states", async () => {
      const flat = await render(ComboboxPopover, {
        items: flatItems,
        listLabel: "Flat options",
        selectedValues: ["alpha"],
      });
      await expectNoAxeViolations(flat.container);

      const multiWithSearchAndFooter = await render(ComboboxPopover, {
        items: flatItems,
        multiple: true,
        showSearch: true,
        showFooter: true,
        selectedValues: ["alpha"],
        initialSelectedValues: ["alpha"],
      });
      await expectNoAxeViolations(multiWithSearchAndFooter.container);

      const grouped = await render(ComboboxPopover, {
        items: groupedItems,
        multiple: true,
        showSearch: true,
        showGroupCounts: true,
        showFooter: true,
        selectedValues: ["g2-1", "standalone"],
        initialSelectedValues: ["g2-1"],
      });
      await expectNoAxeViolations(grouped.container);

      const empty = await render(ComboboxPopover, {
        items: [],
        showSearch: true,
        showFooter: true,
      });
      await expectNoAxeViolations(empty.container);
    });
  });
});
