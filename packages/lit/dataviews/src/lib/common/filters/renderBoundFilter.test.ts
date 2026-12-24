import { describe, expect, it, vi } from "vitest";
import { drawTemplate } from "../../../../testing/index.js";
import renderBoundFilter from "./renderBoundFilter.js";
import type { FilterControlProps } from "./types.js";

type Bound = FilterControlProps<"number" | "date">["control"];

const CONTROL: Bound = {
  kind: "number",
  id: "cpu:gte",
  label: "CPU from",
  name: "cpu__gte",
  type: "number",
  min: 0,
  max: 64,
  value: "4",
  readOnly: false,
  invalid: false,
  message: null,
  hint: null,
  clear: null,
  further: [],
};

const draw = (control: Bound = CONTROL) => {
  const filters = { choose: vi.fn(), type: vi.fn(), match: vi.fn() };
  const root = drawTemplate(
    renderBoundFilter({ control, filters, prefix: "filters", scripted: true }),
  ).firstElementChild as HTMLElement;
  const input = root.querySelector("input");
  if (input === null) throw new Error("expected the input");
  return { root, filters, input };
};

describe("renderBoundFilter", () => {
  it("is a native number input carrying the schema's limits", () => {
    const { root, input } = draw();

    expect(root.className).toBe("ds data-views-filters-bound");
    expect(input.type).toBe("number");
    expect(input.value).toBe("4");
    expect([input.min, input.max, input.step]).toEqual(["0", "64", "any"]);
    expect(input.hasAttribute("aria-describedby")).toBe(false);
  });

  it("is a date input, or text, without limits or a step", () => {
    const { input } = draw({
      ...CONTROL,
      type: "date",
      min: null,
      max: null,
      name: null,
      value: "2026-01-01",
    });

    expect(input.type).toBe("date");
    for (const name of ["min", "max", "step", "name"]) {
      expect(input.hasAttribute(name)).toBe(false);
    }
  });

  it("hands over what is typed, and whether the field can read it", () => {
    const { filters, input } = draw();

    input.value = "16";
    input.dispatchEvent(new Event("input"));
    Object.defineProperty(input, "validity", { value: { badInput: true } });
    input.dispatchEvent(new Event("input"));

    expect(filters.type.mock.calls).toEqual([
      ["cpu:gte", "16", true],
      ["cpu:gte", "16", false],
    ]);
  });

  it("is described by its hint, then by why it does not apply", () => {
    const { root, input } = draw({
      ...CONTROL,
      hint: "Lowest: 2",
      message: "Not a number.",
      invalid: true,
    });

    expect(
      (input.getAttribute("aria-describedby") ?? "")
        .split(" ")
        .map((id) => root.querySelector(`[id="${id}"]`)?.textContent),
    ).toEqual(["Lowest: 2", "Not a number."]);
    expect(root.querySelector(".hint")?.localName).toBe("p");
  });
});
