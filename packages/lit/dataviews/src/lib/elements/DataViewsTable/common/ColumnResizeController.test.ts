import { machineCollection } from "@canonical/dataviews-core/testing";
import { describe, expect, it } from "vitest";
import {
  createStoryProvider,
  drawTable,
  flushUpdates,
} from "../../../../../testing/index.js";
import createColumns from "../../../columns/createColumns.js";

const columns = createColumns({
  collection: machineCollection,
  columns: [
    { field: "name", header: "Host", resizable: true },
    { field: "status" },
  ],
});

const press = (strip: Element, x: number): void => {
  strip.dispatchEvent(
    new PointerEvent("pointerdown", {
      clientX: x,
      isPrimary: true,
      button: 0,
      bubbles: true,
    }),
  );
};

describe("ColumnResizeController", () => {
  const draw = () => {
    const table = drawTable({ provider: createStoryProvider(), columns });
    const strip = table.root.querySelector('[role="separator"]');
    if (strip === null) throw new Error("expected the handle");
    return { ...table, strip };
  };

  it("starts placing on a press that does not travel, with a hint that describes the handle", () => {
    const { page, root, strip } = draw();

    press(strip, 100);
    flushUpdates(page);
    window.dispatchEvent(new PointerEvent("pointerup", { clientX: 100 }));
    flushUpdates(page);

    expect(strip.parentElement?.getAttribute("data-mode")).toBe("placing");
    expect(
      root.getElementById(strip.getAttribute("aria-describedby") ?? "")
        ?.textContent,
    ).toContain("Host column should end");
  });

  it("ends placing with nothing changed on Escape in the heading", () => {
    const { page, strip } = draw();
    const before = strip.getAttribute("aria-valuenow");
    press(strip, 100);
    flushUpdates(page);
    window.dispatchEvent(new PointerEvent("pointerup", { clientX: 100 }));
    flushUpdates(page);

    strip.dispatchEvent(
      new KeyboardEvent("keydown", {
        key: "Escape",
        bubbles: true,
        composed: true,
      }),
    );
    flushUpdates(page);

    expect(strip.parentElement?.hasAttribute("data-mode")).toBe(false);
    expect(strip.getAttribute("aria-valuenow")).toBe(before);
  });

  it("moves the edge with the pointer while it is dragged, and keeps the width on release", () => {
    const { page, strip } = draw();
    const before = Number(strip.getAttribute("aria-valuenow"));

    press(strip, 100);
    flushUpdates(page);
    window.dispatchEvent(new PointerEvent("pointermove", { clientX: 160 }));
    window.dispatchEvent(new PointerEvent("pointerup", { clientX: 160 }));
    flushUpdates(page);

    expect(Number(strip.getAttribute("aria-valuenow"))).toBe(before + 60);
    expect(strip.parentElement?.hasAttribute("data-mode")).toBe(false);
  });
});
