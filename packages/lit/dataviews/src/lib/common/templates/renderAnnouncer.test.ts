import { html } from "lit";
import { describe, expect, it } from "vitest";
import { drawPage } from "../../../../testing/index.js";
import renderAnnouncer from "./renderAnnouncer.js";

describe("renderAnnouncer", () => {
  it("is a polite region that is there, empty, before it speaks", () => {
    const region = drawPage(renderAnnouncer([])).querySelector("div");

    expect(region?.className).toBe("ds data-views-announcer");
    expect(region?.getAttribute("aria-live")).toBe("polite");
    expect(region?.children).toHaveLength(0);
  });

  it("draws each announcement as an element of its own, its words joined", () => {
    const region = drawPage(
      renderAnnouncer([
        { id: 1, words: ["Sorted by Host.", html`<b>Host</b> hidden.`] },
        { id: 2, words: ["3 machines."] },
      ]),
    ).querySelector("div");

    expect([...(region?.children ?? [])].map((p) => p.textContent)).toEqual([
      "Sorted by Host. Host hidden.",
      "3 machines.",
    ]);
  });

  it("is a dialog's own status region, read whole, where it is atomic", () => {
    const region = drawPage(
      renderAnnouncer([{ id: 1, words: ["3 machines."] }], { atomic: true }),
    ).querySelector("div");

    expect(region?.getAttribute("role")).toBe("status");
    expect(region?.getAttribute("aria-atomic")).toBe("true");
    expect(region?.hasAttribute("aria-live")).toBe(false);
    expect(region?.textContent).toBe("3 machines.");
  });
});
