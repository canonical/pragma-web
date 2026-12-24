import type { FiltersControl } from "@canonical/dataviews-core/bindings";
import { describe, expect, it, vi } from "vitest";
import { drawTemplate } from "../../../../testing/index.js";
import renderFilterControl from "./renderFilterControl.js";

const BASE = { id: "one", label: "One", name: null, further: [] };
const INPUT = {
  value: "",
  readOnly: false,
  invalid: false,
  message: null,
  clear: null,
};
const BOUND = { ...BASE, ...INPUT, min: null, max: null, hint: null };

const listDrawn = (control: FiltersControl): string[] =>
  [
    ...drawTemplate(
      renderFilterControl({
        control,
        filters: { choose: vi.fn(), type: vi.fn(), match: vi.fn() },
        prefix: "filters",
        scripted: true,
      }),
    ).children,
  ].map(({ className }) => className.replace("ds data-views-filters-", ""));

describe("renderFilterControl", () => {
  it("draws the control of its field's kind", () => {
    expect(
      (
        [
          { ...BASE, kind: "choices", options: [], switch: null },
          { ...BASE, kind: "presence", choices: [] },
          { ...BOUND, kind: "number", type: "number" },
          { ...BOUND, kind: "date", type: "date" },
          { ...BASE, ...INPUT, kind: "text", match: null },
        ] as const
      ).map(listDrawn),
    ).toEqual([["choices"], ["presence"], ["bound"], ["bound"], ["text"]]);
  });

  it("draws the conjuncts it does not edit after it", () => {
    const further = [
      {
        id: "also",
        label: "One, too",
        clear: { id: "clear", label: "Clear", href: null },
        name: null,
        values: [],
      },
    ];

    expect(
      listDrawn({ ...BASE, further, kind: "presence", choices: [] }),
    ).toEqual(["presence", "further-conjuncts"]);
  });
});
