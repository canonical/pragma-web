import { render } from "@canonical/svelte-ssr-test";
import { describe, expect, it } from "vitest";
import { ComboboxInput } from "./index.js";
import type { ComboboxInputProps } from "./types.js";

const fruits = [
  { value: "apple", label: "Apple" },
  { value: "banana", label: "Banana" },
];

const renderHtml = (props: ComboboxInputProps): string =>
  render(ComboboxInput, { props }).container.innerHTML.replaceAll(
    /<!--[\s\S]*?-->/g,
    "",
  );

describe("ComboboxInput (SSR)", () => {
  it("renders the selected item, chevron suffix, and hidden input in single mode", () => {
    const html = renderHtml({
      name: "fruit",
      options: fruits,
      value: "banana",
    });
    expect(html).toContain('value="Banana"');
    expect(html).toContain('type="hidden" name="fruit" value="banana"');
    expect(html).toContain("/icons/chevron-down.svg#chevron-down");
  });

  it("renders chips, count badge suffix, and hidden inputs in multiple mode", () => {
    const html = renderHtml({
      multiple: true,
      name: "fruit",
      options: fruits,
      value: ["apple", "banana"],
    });
    expect(html).toContain("ds chip information selection-chip");
    expect(html).toContain("Apple");
    expect(html).toContain("Banana");
    expect(html).toContain('class="ds badge"');
    expect(html).toContain('type="hidden" name="fruit" value="apple"');
    expect(html).toContain('type="hidden" name="fruit" value="banana"');
  });

  it("renders locked icon suffix and static chips in readonly mode", () => {
    const html = renderHtml({
      multiple: true,
      readonly: true,
      name: "fruit",
      options: fruits,
      value: ["apple"],
    });
    expect(html).toContain("/icons/locked.svg#locked");
    expect(html).toContain('<span class="ds chip information selection-chip">');
  });
});
