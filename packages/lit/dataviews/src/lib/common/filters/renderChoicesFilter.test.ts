import { describe, expect, it, vi } from "vitest";
import { drawTemplate } from "../../../../testing/index.js";
import renderChoicesFilter from "./renderChoicesFilter.js";

describe("renderChoicesFilter", () => {
  it("draws a checkbox per option under its legend, and the switch to the other set", () => {
    const filters = { choose: vi.fn(), type: vi.fn(), match: vi.fn() };
    const group = drawTemplate(
      renderChoicesFilter({
        control: {
          kind: "choices",
          id: "status:isNone",
          label: "Status is none of",
          name: null,
          options: [
            {
              id: "failed",
              label: "Failed",
              value: "failed",
              checked: true,
              disabled: false,
              count: null,
            },
          ],
          switch: {
            id: "switch",
            label: "Match any of these instead",
            href: null,
          },
          further: [],
        },
        filters,
        prefix: "filters",
        scripted: true,
      }),
    ).querySelector("fieldset");

    group?.querySelector("button")?.click();

    expect(group?.className).toBe("ds data-views-filters-choices");
    expect(group?.querySelector("legend")?.textContent).toBe(
      "Status is none of",
    );
    expect(group?.querySelector("input")?.type).toBe("checkbox");
    expect(group?.querySelector("button")?.className).toContain("switch");
    expect(filters.choose).toHaveBeenCalledExactlyOnceWith("switch");
  });
});
