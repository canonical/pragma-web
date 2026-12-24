import type { FiltersControl } from "@canonical/dataviews-core/bindings";
import { describe, expect, it, vi } from "vitest";
import { drawTemplate } from "../../../../testing/index.js";
import renderTextFilter from "./renderTextFilter.js";

const CONTROL: Extract<FiltersControl, { readonly kind: "text" }> = {
  kind: "text",
  id: "name:0",
  label: "Name contains",
  name: "name__contains",
  value: "web",
  readOnly: false,
  invalid: false,
  message: null,
  clear: { id: "clear", label: "Clear Name contains" },
  match: {
    id: "match",
    label: "How Name matches",
    current: "is",
    options: [
      { operator: "contains", label: "Name contains", disabled: false },
      { operator: "is", label: "Name is", disabled: false },
      { operator: "endsWith", label: "Name ends with", disabled: true },
    ],
  },
  further: [],
};

const draw = (control = CONTROL) => {
  const filters = { choose: vi.fn(), type: vi.fn(), match: vi.fn() };
  const root = drawTemplate(
    renderTextFilter({ control, filters, prefix: "filters", scripted: true }),
  ).firstElementChild as HTMLElement;
  return { root, filters, input: root.querySelector("input") };
};

describe("renderTextFilter", () => {
  it("draws the label, the select of how it matches, the input and the Clear as direct children", () => {
    const { root, input } = draw();

    expect(root.className).toBe("ds data-views-filters-text");
    expect(
      [...root.children].map(({ localName, className }) =>
        `${localName}.${className}`.replace("ds button tertiary ", ""),
      ),
    ).toEqual([
      "label.label",
      "select.operator",
      "input.input",
      "button.clear",
      "p.feedback",
    ]);
    expect(root.querySelector("label")?.htmlFor).toBe(input?.id);
    expect(input?.value).toBe("web");
    expect(input?.name).toBe("name__contains");
    expect(input?.getAttribute("aria-invalid")).toBe("false");
  });

  it("hands over what is typed, how it matches, and clears what applies", () => {
    const { root, filters, input } = draw();
    const select = root.querySelector("select");
    if (input == null || select == null) throw new Error("expected controls");
    expect(select.value).toBe("is");
    expect(select.options[2]?.disabled).toBe(true);

    input.value = "db";
    input.dispatchEvent(new Event("input"));
    select.value = "contains";
    select.dispatchEvent(new Event("change"));
    root.querySelector("button")?.click();

    expect(filters.type).toHaveBeenCalledExactlyOnceWith("name:0", "db", true);
    expect(filters.match).toHaveBeenCalledExactlyOnceWith("match", "contains");
    expect(filters.choose).toHaveBeenCalledExactlyOnceWith("clear");
  });

  it("is described by why it does not apply, with no Clear or select where it has none", () => {
    const { root, input } = draw({
      ...CONTROL,
      name: null,
      readOnly: true,
      invalid: true,
      message: "Refused.",
      clear: null,
      match: null,
    });
    const feedback = root.querySelector('[role="status"]');

    expect(feedback?.textContent).toBe("Refused.");
    expect(input?.getAttribute("aria-describedby")).toBe(feedback?.id);
    expect(input?.getAttribute("aria-invalid")).toBe("true");
    expect(input?.readOnly).toBe(true);
    expect(input?.hasAttribute("name")).toBe(false);
    expect(root.querySelector("button, select")).toBeNull();
  });
});
