import { html } from "lit";
import { describe, expect, it, vi } from "vitest";
import { drawTemplate } from "../../../../testing/index.js";
import renderFilterInput from "./renderFilterInput.js";

describe("renderFilterInput", () => {
  it("draws the label, what stands between, the input found by its control's id, and its Clear", () => {
    const filters = { choose: vi.fn(), type: vi.fn(), match: vi.fn() };
    const root = drawTemplate(
      renderFilterInput(
        {
          control: {
            kind: "text",
            id: "name contains",
            label: "Name contains",
            name: null,
            value: "web",
            readOnly: false,
            invalid: false,
            message: null,
            clear: { id: "clear", label: "Clear Name contains" },
            match: null,
            further: [],
          },
          filters,
          prefix: "filters",
          scripted: true,
        },
        ["why"],
        html`<i></i>`,
      ),
    );
    const input = root.querySelector("input");

    root.querySelector("button")?.click();

    expect([...root.children].map(({ localName }) => localName)).toEqual([
      "label",
      "i",
      "input",
      "button",
    ]);
    expect(input?.id).toBe("filters-name%20contains");
    expect(input?.dataset.control).toBe("name contains");
    expect(input?.getAttribute("aria-describedby")).toBe("why");
    expect(filters.choose).toHaveBeenCalledExactlyOnceWith("clear");
  });
});
