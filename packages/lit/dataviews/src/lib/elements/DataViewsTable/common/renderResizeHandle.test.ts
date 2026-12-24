import {
  installResizeObserverStandIn,
  machineCollection,
} from "@canonical/dataviews-core/testing";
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
    {
      field: "name",
      header: "Host",
      resizable: true,
      sizing: { kind: "flex", weight: 1, minPx: 120, maxPx: 320 },
    },
    { field: "status", resizable: true },
  ],
});

describe("renderResizeHandle", () => {
  const draw = () => {
    const observer = installResizeObserverStandIn();
    const table = drawTable({ provider: createStoryProvider(), columns });
    const inner = table.root.querySelector("table");
    if (inner === null) throw new Error("expected the table");
    observer.resize(inner, 600);
    flushUpdates(table.page);
    observer.uninstall();
    const strips = [
      ...table.root.querySelectorAll<HTMLElement>('[role="separator"]'),
    ];
    return { ...table, strips };
  };

  it("is a separator on each resizable column's edge but the last, named by its heading", () => {
    const { root, strips } = draw();
    const [strip] = strips;

    expect(strips).toHaveLength(1);
    expect(strip?.parentElement?.className).toBe("ds data-table-resize-handle");
    expect(strip?.tabIndex).toBe(0);
    expect(
      root.getElementById(strip?.getAttribute("aria-labelledby") ?? "")
        ?.textContent,
    ).toBe("Host");
  });

  it("reports the column's width and the bounds it is held to", () => {
    const [strip] = draw().strips;

    expect(strip?.getAttribute("aria-valuemin")).toBe("120");
    expect(strip?.getAttribute("aria-valuemax")).toBe("320");
    expect(Number(strip?.getAttribute("aria-valuenow"))).toBeGreaterThanOrEqual(
      120,
    );
    expect(strip?.getAttribute("aria-valuetext")).toContain("pixels");
  });

  it("steps the edge by the arrow keys, and stops at the column's bounds", () => {
    const { page, strips } = draw();
    const [strip] = strips;
    const before = Number(strip?.getAttribute("aria-valuenow"));

    strip?.dispatchEvent(
      new KeyboardEvent("keydown", { key: "ArrowLeft", bubbles: true }),
    );
    flushUpdates(page);
    expect(Number(strip?.getAttribute("aria-valuenow"))).toBeLessThan(before);

    for (let step = 0; step < 30; step += 1) {
      strip?.dispatchEvent(
        new KeyboardEvent("keydown", { key: "ArrowRight", bubbles: true }),
      );
      flushUpdates(page);
    }
    expect(strip?.getAttribute("aria-valuenow")).toBe("320");
  });
});
