import { render } from "@canonical/svelte-ssr-test";
import { createRawSnippet } from "svelte";
import { describe, expect, it } from "vitest";
import { ComboboxPopover } from "./index.js";
import type { ComboboxItem, ComboboxPopoverProps } from "./types.js";

const groupedItems: ComboboxItem[] = [
  {
    id: "group-1",
    label: "Group 1",
    defaultExpanded: false,
    options: [{ value: "item-1-1", label: "Item 1.1", count: 12 }],
  },
  {
    id: "group-2",
    label: "Group 2",
    defaultExpanded: true,
    options: [
      { value: "item-2-1", label: "Item 2.1", count: 20 },
      { value: "item-2-2", label: "Item 2.2", count: 10 },
    ],
  },
  { value: "standalone", label: "Standalone" },
];

const renderHtml = (props: ComboboxPopoverProps): string =>
  render(ComboboxPopover, { props }).container.innerHTML.replaceAll(
    /<!--[\s\S]*?-->/g,
    "",
  );

describe("ComboboxPopover (SSR)", () => {
  it("renders flat single-select listbox markup without client runtime", () => {
    const html = renderHtml({
      items: [
        { value: "apple", label: "Apple", count: 5 },
        { value: "banana", label: "Banana" },
      ],
      listId: "ssr-flat",
      listLabel: "Fruits",
      selectedValues: ["apple"],
    });
    expect(html).toContain('class="ds combobox-popover"');
    expect(html).toContain('id="ssr-flat"');
    expect(html).toContain('role="listbox"');
    expect(html).toContain('aria-label="Fruits"');
    expect(html).toContain('aria-selected="true"');
    expect(html).toContain(">Apple<");
    expect(html).toContain(">5<");
  });

  it("renders search, grouped categories, badges, checkboxes, and footer actions", () => {
    const html = renderHtml({
      items: groupedItems,
      multiple: true,
      showSearch: true,
      showGroupCounts: true,
      showFooter: true,
      selectedValues: ["item-2-1"],
      initialSelectedValues: ["item-2-1"],
      popover: "manual",
      open: false,
    });
    expect(html).toContain('popover="manual"');
    expect(html).toContain('type="search"');
    expect(html).toContain('class="group"');
    expect(html).toContain('class="ds badge"');
    expect(html).toContain("Select all");
    expect(html).toContain("Clear");
    expect(html).toContain("Reset");
  });

  it("renders custom snippet empty state and hidden inline state", () => {
    const html = renderHtml({
      items: [],
      open: false,
      emptyState: createRawSnippet(() => ({
        render: () => "<p>Nothing matched</p>",
      })),
    });
    expect(html).toContain("hidden");
    expect(html).toContain('role="status"');
    expect(html).toContain("<p>Nothing matched</p>");
  });
});
