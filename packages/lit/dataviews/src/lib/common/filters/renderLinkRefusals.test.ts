import { describe, expect, it, vi } from "vitest";
import { drawTemplate } from "../../../../testing/index.js";
import renderLinkRefusals from "./renderLinkRefusals.js";

describe("renderLinkRefusals", () => {
  it("lists each refusal with its reason under the label that names the list, and a Clear where one withheld", () => {
    const root = drawTemplate(
      renderLinkRefusals({
        refusals: [
          {
            id: "status",
            text: "Status: no.",
            clear: { id: "clear:status", label: "Clear Status", href: "/m" },
          },
          { id: "sort", text: "Sort: no.", clear: null },
        ],
        label: "Not applied from the link",
        prefix: "filters",
        scripted: false,
        onChoose: vi.fn(),
      }),
    ).firstElementChild;
    const list = root?.querySelector("ul");

    expect(root?.className).toBe("ds data-views-filters-link-refusals");
    expect(
      root?.querySelector(`#${list?.getAttribute("aria-labelledby")}`)
        ?.textContent,
    ).toBe("Not applied from the link");
    expect(
      [...(list?.querySelectorAll(".reason") ?? [])].map(
        ({ textContent }) => textContent,
      ),
    ).toEqual(["Status: no.", "Sort: no."]);
    expect(
      [...(list?.querySelectorAll("a.clear") ?? [])].map((link) =>
        link.getAttribute("href"),
      ),
    ).toEqual(["/m"]);
  });
});
