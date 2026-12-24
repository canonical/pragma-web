import { html } from "lit";
import { describe, expect, it } from "vitest";
import { drawTemplate } from "../../../../../testing/index.js";
import renderQueryChips from "./renderQueryChips.js";

describe("renderQueryChips", () => {
  it("lists each chip as an item of one named list", () => {
    const list = drawTemplate(
      renderQueryChips({
        label: "Applied filters",
        className: "chips",
        chips: ["one", "two"].map((key) => ({
          key,
          chip: html`<b>${key}</b>`,
        })),
      }),
    ).querySelector("ul");

    expect(list?.className).toBe("ds query-chips chips");
    expect(list?.getAttribute("role")).toBe("list");
    expect(list?.getAttribute("aria-label")).toBe("Applied filters");
    expect(
      [...(list?.querySelectorAll(":scope > li > b") ?? [])].map(
        ({ textContent }) => textContent,
      ),
    ).toEqual(["one", "two"]);
  });

  it("is named by what a heading of the same tree says, in place of a label", () => {
    const list = drawTemplate(
      renderQueryChips({ labelledBy: "applied-filters", chips: [] }),
    ).querySelector("ul");

    expect(list?.getAttribute("aria-labelledby")).toBe("applied-filters");
    expect(list?.hasAttribute("aria-label")).toBe(false);
  });
});
