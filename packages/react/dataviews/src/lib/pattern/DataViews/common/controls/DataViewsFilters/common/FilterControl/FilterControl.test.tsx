import type { FiltersControl } from "@canonical/dataviews-core/bindings";
import { render } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import FilterControl from "./FilterControl.js";

const BASE = {
  id: "one",
  label: "One",
  name: null,
  further: [],
};
const INPUT = {
  value: "",
  readOnly: false,
  invalid: false,
  message: null,
  clear: null,
};
const BOUND = { ...BASE, ...INPUT, min: null, max: null, hint: null };

const listDrawn = (control: FiltersControl) => {
  const filters = { choose: vi.fn(), type: vi.fn(), match: vi.fn() };
  const { container } = render(
    <FilterControl control={control} filters={filters} />,
  );
  return [...container.children].map(({ className }) =>
    className.replace("ds data-views-filters-", ""),
  );
};

describe("FilterControl", () => {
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

  it("draws again only for a control that changed", () => {
    const readLabel = vi.fn(() => "One");
    const filters = { choose: vi.fn(), type: vi.fn(), match: vi.fn() };
    const createControl = (): FiltersControl => ({
      ...BASE,
      kind: "presence",
      choices: [],
      get label() {
        return readLabel();
      },
    });
    const control = createControl();
    const { rerender } = render(
      <FilterControl control={control} filters={filters} />,
    );
    readLabel.mockClear();
    rerender(<FilterControl control={control} filters={filters} />);
    expect(readLabel).not.toHaveBeenCalled();
    rerender(<FilterControl control={createControl()} filters={filters} />);
    expect(readLabel).toHaveBeenCalled();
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
