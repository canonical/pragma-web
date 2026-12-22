import { renderToString } from "react-dom/server";
import { describe, expect, it } from "vitest";
import Component from "./ComboboxPopover.js";
import type { ComboboxItem } from "./types.js";

const ssrItems: ComboboxItem[] = [
  {
    id: "group-1",
    label: "Group 1",
    options: [
      { value: "a", label: "Option A", count: 10 },
      { value: "b", label: "Option B", count: 5 },
    ],
  },
  { value: "c", label: "Option C" },
];

describe("ComboboxPopover (SSR)", () => {
  it("renders without throwing", () => {
    expect(() => {
      renderToString(<Component items={ssrItems} />);
    }).not.toThrow();
  });

  it("renders options, search, and footer into static HTML", () => {
    const html = renderToString(
      <Component
        items={ssrItems}
        multiple
        showSearch
        showGroupCounts
        showFooter
        selectedValues={["a"]}
        initialSelectedValues={[]}
      />,
    );

    expect(html).toContain("ds combobox-popover");
    expect(html).toContain("Search options");
    expect(html).toContain("Group 1");
    expect(html).toContain("Option A");
    expect(html).toContain("Select all");
    expect(html).toContain("Clear");
    expect(html).toContain("Reset");
  });

  it("renders the empty state on the server when items are empty", () => {
    const html = renderToString(<Component items={[]} />);
    expect(html).toContain("No matching options");
    expect(html).toContain('role="status"');
  });
});
