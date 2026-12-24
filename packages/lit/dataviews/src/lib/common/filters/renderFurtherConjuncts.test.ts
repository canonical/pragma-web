import { describe, expect, it, vi } from "vitest";
import { drawTemplate } from "../../../../testing/index.js";
import renderFurtherConjuncts from "./renderFurtherConjuncts.js";

describe("renderFurtherConjuncts", () => {
  it("draws a read-only row for each conjunct: what a form submits for it, and its Clear", () => {
    const onChoose = vi.fn();
    const list = drawTemplate(
      renderFurtherConjuncts({
        conjuncts: [
          {
            id: "tags:also:isAny:1",
            label: "Tags is any of nvme",
            clear: { id: "clear", label: "Clear", href: null },
            name: "tags__isAny__1",
            values: ["nvme", "ssd"],
          },
        ],
        scripted: true,
        onChoose,
      }),
    ).querySelector("ul");

    list?.querySelector("button")?.click();

    expect(list?.className).toBe("ds data-views-filters-further-conjuncts");
    expect(list?.querySelector("li")?.className).toBe(
      "ds data-views-filters-further-conjunct",
    );
    expect(list?.querySelector(".conjunct")?.textContent).toBe(
      "Tags is any of nvme",
    );
    expect(
      [...(list?.querySelectorAll("input") ?? [])].map(
        ({ type, name, value }) => [type, name, value],
      ),
    ).toEqual([
      ["hidden", "tags__isAny__1", "nvme"],
      ["hidden", "tags__isAny__1", "ssd"],
    ]);
    expect(onChoose).toHaveBeenCalledExactlyOnceWith("clear");
  });
});
