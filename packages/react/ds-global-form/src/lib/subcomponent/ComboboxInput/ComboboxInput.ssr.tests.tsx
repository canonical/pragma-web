import { renderToString } from "react-dom/server";
import { describe, expect, it } from "vitest";
import type { Option } from "../types.js";
import { ComboboxInput } from "./ComboboxInput.js";

const fruits: Option[] = [
  { value: "apple", label: "Apple" },
  { value: "banana", label: "Banana" },
];

describe("ComboboxInput (SSR)", () => {
  it("renders the selected item, chevron suffix, and hidden input in single mode", () => {
    const html = renderToString(
      <ComboboxInput name="fruit" options={fruits} value="banana" />,
    );
    expect(html).toContain('value="Banana"');
    expect(html).toContain('type="hidden" name="fruit" value="banana"');
    expect(html).toContain("/icons/chevron-down.svg#chevron-down");
  });

  it("renders chips, count badge suffix, and hidden inputs in multiple mode", () => {
    const html = renderToString(
      <ComboboxInput
        multiple
        name="fruit"
        options={fruits}
        value={["apple", "banana"]}
      />,
    );
    expect(html).toContain("ds chip information selection-chip");
    expect(html).toContain("Apple");
    expect(html).toContain("Banana");
    expect(html).toContain("ds badge");
    expect(html).toContain('type="hidden" name="fruit" value="apple"');
    expect(html).toContain('type="hidden" name="fruit" value="banana"');
  });

  it("draws no combobox or list role before scripts run", () => {
    const html = renderToString(
      <ComboboxInput
        aria-label="Fruit"
        multiple
        options={[...fruits, { label: "Citrus", options: fruits }]}
      />,
    );
    expect(html).toContain("Apple");
    expect(html).not.toMatch(
      /role="(combobox|listbox|option)"|aria-(selected|expanded|autocomplete)/,
    );
  });

  it("renders locked icon suffix and static tags in readOnly mode", () => {
    const html = renderToString(
      <ComboboxInput
        multiple
        readOnly
        name="fruit"
        options={fruits}
        value={["apple"]}
      />,
    );
    expect(html).toContain("/icons/locked.svg#locked");
    expect(html).toContain(
      '<span title="Apple" class="ds tag information selection-tag">',
    );
  });
});
