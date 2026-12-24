import {
  createAddressedNavigation,
  machineCollection,
} from "@canonical/dataviews-core/testing";
import { html } from "lit";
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
    { field: "name", header: "Host", sortable: true },
    { field: "region", header: html`<em>Region</em>` },
  ],
});

const findHeading = (root: ShadowRoot, id: string): HTMLElement => {
  const cell = root.querySelector<HTMLElement>(
    `th[data-control="heading:${id}"]`,
  );
  if (cell === null) throw new Error(`expected the heading of ${id}`);
  return cell;
};

describe("renderHeaderCell", () => {
  it("heads a column with its label, text or drawn, and carries its control's id", () => {
    const { root } = drawTable({ provider: createStoryProvider(), columns });
    const host = findHeading(root, "name");
    const region = findHeading(root, "region");

    expect(host.className).toBe("ds data-table-header-cell");
    expect(host.getAttribute("scope")).toBe("col");
    expect(host.getAttribute("aria-labelledby")).toBe("heading-name");
    expect(root.getElementById("heading-name")?.textContent).toBe("Host");
    expect(region.querySelector(".label > em")?.textContent).toBe("Region");
  });

  it("sorts by its column through a button once scripts run, and says the order on the cell", () => {
    const provider = createStoryProvider();
    const { page, root } = drawTable({ provider, columns });
    const host = findHeading(root, "name");
    expect(host.hasAttribute("aria-sort")).toBe(false);

    host.querySelector<HTMLButtonElement>("button.sort")?.click();
    flushUpdates(page);

    expect(provider.store.query.state.get().slice.sort).toEqual([
      { field: "name", direction: "asc" },
    ]);
    expect(host.getAttribute("aria-sort")).toBe("ascending");
    expect(host.querySelector("button.sort use")?.getAttribute("href")).toMatch(
      /#chevron-up$/,
    );
    expect(
      root.getElementById(
        host.querySelector("button.sort")?.getAttribute("aria-describedby") ??
          "",
      )?.textContent,
    ).toBe("ascending");
  });

  it("adds a term where Shift is held", () => {
    const provider = createStoryProvider();
    provider.store.query.setSort([{ field: "status", direction: "asc" }]);
    const { page, root } = drawTable({ provider, columns });

    findHeading(root, "name")
      .querySelector("button.sort")
      ?.dispatchEvent(
        new MouseEvent("click", { shiftKey: true, bubbles: true }),
      );
    flushUpdates(page);

    expect(
      provider.store.query.state.get().slice.sort.map(({ field }) => field),
    ).toEqual(["status", "name"]);
  });

  it("offers a column that does not sort nothing to activate", () => {
    const { root } = drawTable({ provider: createStoryProvider(), columns });

    expect(findHeading(root, "region").querySelector(".sort")).toBeNull();
  });

  it("keeps no link once scripts run, over an address too", () => {
    const { root } = drawTable({
      provider: createStoryProvider({
        navigation: createAddressedNavigation(),
      }),
      columns,
    });

    expect(findHeading(root, "name").querySelector("a")).toBeNull();
  });
});
