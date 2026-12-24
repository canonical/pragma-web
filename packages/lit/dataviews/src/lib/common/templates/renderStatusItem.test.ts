import { describe, expect, it } from "vitest";
import { drawTemplate } from "../../../../testing/index.js";
import renderStatusItem from "./renderStatusItem.js";

describe("renderStatusItem", () => {
  it("says a status that ends a wait in a status region", () => {
    const item = drawTemplate(
      renderStatusItem({ status: "no-data" }, "There is nothing here yet."),
    ).querySelector(".status");

    expect(item?.getAttribute("data-status")).toBe("no-data");
    expect(item?.querySelector('[role="status"]')?.textContent).toBe(
      "There is nothing here yet.",
    );
  });

  it("leaves a status that only passes out of any region", () => {
    const item = drawTemplate(
      renderStatusItem({ status: "pending" }, "Loading…"),
    ).querySelector(".status");

    expect(item?.textContent).toBe("Loading…");
    expect(item?.querySelector('[role="status"]')).toBeNull();
  });
});
