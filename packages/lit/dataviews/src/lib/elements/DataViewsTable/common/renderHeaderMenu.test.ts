import {
  installFakeClock,
  installPopoverStandIn,
  machineCollection,
} from "@canonical/dataviews-core/testing";
import { html } from "lit";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import {
  createStoryProvider,
  drawTable,
  flushUpdates,
} from "../../../../../testing/index.js";
import createColumns from "../../../columns/createColumns.js";

const columns = createColumns({
  collection: machineCollection,
  columns: [
    { field: "name", header: "Host", sortable: true },
    { field: "status", header: html`<em>Status</em>` },
    { field: "cores", header: "Cores" },
  ],
});

describe("renderHeaderMenu", () => {
  let uninstall: () => void;
  beforeAll(() => {
    uninstall = installPopoverStandIn();
  });
  afterAll(() => uninstall());

  const draw = () => {
    const provider = createStoryProvider();
    const table = drawTable({ provider, columns });
    const open = async (column: string): Promise<HTMLElement[]> => {
      table.root
        .querySelector<HTMLElement>(
          `th[data-control="heading:${column}"] .ds.data-table-header-menu`,
        )
        ?.click();
      await Promise.resolve();
      flushUpdates(table.page);
      return [...table.root.querySelectorAll<HTMLElement>('[role="menuitem"]')];
    };
    return { ...table, provider, open };
  };

  it("names its button after its column, by reference where the heading is drawn", () => {
    const { root } = draw();
    const name = (column: string) => {
      const button = root.querySelector(
        `th[data-control="heading:${column}"] .ds.data-table-header-menu`,
      );
      return root.getElementById(button?.getAttribute("aria-labelledby") ?? "")
        ?.textContent;
    };

    expect(name("name")).toBe("Column options for Host");
    expect(name("status")).toBe("Column options for Status");
  });

  it("lists the ordering's items, then the column's own", async () => {
    const { open } = draw();

    const sortable = (await open("name")).map((item) => item.textContent);
    expect(sortable.slice(0, 2)).toEqual(["Sort ascending", "Sort descending"]);
    expect(sortable.slice(2)).toContain("Hide column");
    expect(sortable.slice(2)).toContain("Move column right");

    const plain = (await open("cores")).map((item) => item.textContent);
    expect(plain).not.toContain("Sort ascending");
    expect(plain).toContain("Hide column");
  });

  it("sorts, hides and moves its column, and says a hide through the table's region", async () => {
    installFakeClock("every");
    const { page, root, provider, open } = draw();

    (await open("name"))
      .find((item) => item.textContent === "Sort descending")
      ?.click();
    expect(provider.store.query.state.get().slice.sort).toEqual([
      { field: "name", direction: "desc" },
    ]);

    (await open("cores"))
      .find((item) => item.textContent === "Move column left")
      ?.click();
    flushUpdates(page);
    expect(
      [...root.querySelectorAll("thead th")].map((th) =>
        th.getAttribute("data-control"),
      ),
    ).toEqual(["heading:name", "heading:cores", "heading:status"]);

    (await open("cores"))
      .find((item) => item.textContent === "Hide column")
      ?.click();
    flushUpdates(page);
    await vi.advanceTimersByTimeAsync(100);
    flushUpdates(page);
    expect(root.querySelector('th[data-control="heading:cores"]')).toBeNull();
    expect(root.querySelector("[aria-live]")?.textContent).toContain("Cores");
    vi.useRealTimers();
  });
});
