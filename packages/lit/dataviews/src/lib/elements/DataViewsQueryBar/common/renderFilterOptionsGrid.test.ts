import { html } from "lit";
import { describe, expect, it } from "vitest";
import { drawTemplate } from "../../../../../testing/index.js";
import renderFilterOptionsGrid from "./renderFilterOptionsGrid.js";

describe("renderFilterOptionsGrid", () => {
  it("holds its filters in one grid", () => {
    const grid = drawTemplate(
      renderFilterOptionsGrid(html`<i></i><i></i>`),
    ).firstElementChild;

    expect(grid?.className).toBe("ds filter-options-grid");
    expect(grid?.children).toHaveLength(2);
  });
});
