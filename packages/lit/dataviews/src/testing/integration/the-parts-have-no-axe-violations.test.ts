import {
  createAddressedNavigation,
  createEmptySource,
  createStandInViewStore,
  installPopoverStandIn,
  installResizeObserverStandIn,
  machineCollection,
  standInDialogs,
} from "@canonical/dataviews-core/testing";
import { html } from "lit";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import {
  createStoryProvider,
  drawPage,
  expectNoAxeViolations,
  flushUpdates,
} from "../../../testing/index.js";
import { createColumns } from "../../index.js";
import { virtualizeRows } from "../../lib/virtualization/index.js";
import "../../lib/elements/DataTableSettingsMenu/index.js";
import "../../lib/elements/DataViews/index.js";
import "../../lib/elements/DataViewsActionBar/index.js";
import "../../lib/elements/DataViewsFilters/index.js";
import "../../lib/elements/DataViewsPagination/index.js";
import "../../lib/elements/DataViewsQueryBar/index.js";
import "../../lib/elements/DataViewsSavedViews/index.js";
import "../../lib/elements/DataViewsSearch/index.js";
import "../../lib/elements/DataViewsSortPanel/index.js";
import "../../lib/elements/DataViewsTable/index.js";

const columns = createColumns({
  collection: machineCollection,
  columns: [
    { field: "name", header: "Host", sortable: true, rowHeader: true },
    { field: "status", sortable: true, resizable: true },
    { field: "owner" },
  ],
});

describe("the parts have no axe violations", () => {
  let uninstall: () => void;
  beforeAll(() => {
    standInDialogs();
    uninstall = installPopoverStandIn();
  });
  afterAll(() => uninstall());

  it("draws an accessible root, table and pagination, sorted and partly selected", async () => {
    const provider = createStoryProvider({
      query: "sort=name__asc&page=2&size=5",
      prepare: ({ store }) => store.selection.add(["m-06"]),
    });

    const page = drawPage(
      html`<ds-data-views .provider=${provider}
        ><ds-data-views-table
          label="Machines"
          selectable
          .columns=${columns}
        ></ds-data-views-table
        ><ds-data-views-pagination></ds-data-views-pagination
      ></ds-data-views>`,
    );

    await expectNoAxeViolations(page);
  });

  it("stays accessible with a heading's menu open", async () => {
    const page = drawPage(
      html`<ds-data-views-table
        label="Machines"
        .provider=${createStoryProvider()}
        .columns=${columns}
      ></ds-data-views-table>`,
    );
    page
      .querySelector("ds-data-views-table")
      ?.shadowRoot?.querySelector<HTMLElement>(".ds.data-table-header-menu")
      ?.click();
    await Promise.resolve();
    flushUpdates(page);

    await expectNoAxeViolations(page);
  });

  it("draws an accessible search, with a hint, over an address and without one", async () => {
    const page = drawPage(
      html`<ds-data-views .provider=${createStoryProvider({ query: "q=birch" })}
          ><ds-data-views-search
            description="Searches hosts and owners."
          ></ds-data-views-search
        ></ds-data-views
        ><ds-data-views
          .provider=${createStoryProvider({
            navigation: createAddressedNavigation(),
          })}
          ><ds-data-views-search label="Search machines"></ds-data-views-search
        ></ds-data-views>`,
    );

    await expectNoAxeViolations(page);
  });

  it("draws accessible filters, with every kind of control, a refusal and More filters open", async () => {
    const provider = createStoryProvider({
      query: "status=failed&status__isNone=melted&cores__gte=0",
      navigation: createAddressedNavigation(),
      facets: ["status", "cores"],
    });
    const page = drawPage(
      html`<ds-data-views .provider=${provider}
        ><ds-data-views-filters
          .primary=${["status", "cores"]}
        ></ds-data-views-filters
      ></ds-data-views>`,
    );
    page
      .querySelector("ds-data-views-filters")
      ?.shadowRoot?.querySelector<HTMLElement>("summary")
      ?.click();
    flushUpdates(page);

    await expectNoAxeViolations(page);
  });

  /** A query bar over a query of two clauses, with its quick filters. */
  const drawBar = () => {
    const page = drawPage(
      html`<ds-data-views
        .provider=${createStoryProvider({
          query: "status=failed&cores__gte=4&q=birch",
        })}
        ><ds-data-views-query-bar
          .quickFilters=${["status", "cores", "owner"]}
        ></ds-data-views-query-bar
      ></ds-data-views>`,
    );
    const bar = page.querySelector("ds-data-views-query-bar");
    const root = bar?.shadowRoot;
    if (bar == null || root == null) throw new Error("expected the bar");
    return { page, bar, root };
  };

  it("draws an accessible query bar, with its chips, its quick filters and its suggestions open", async () => {
    const { page, root } = drawBar();
    await expectNoAxeViolations(page);

    const entry = root.querySelector<HTMLInputElement>(
      '[data-control="entry"]',
    );
    if (entry == null) throw new Error("expected the entry");
    entry.focus();
    entry.value = "ow";
    entry.dispatchEvent(new Event("input", { bubbles: true }));
    flushUpdates(page);
    expect(
      root
        .querySelector(".ds.query-input-suggestions")
        ?.matches(":popover-open"),
    ).toBe(true);

    await expectNoAxeViolations(page);
  });

  it("stays accessible with a quick filter's panel open, and with the narrow bar's sheet open", async () => {
    const observer = installResizeObserverStandIn();
    const { page, bar, root } = drawBar();
    root.querySelector<HTMLElement>(".ds.filter-button")?.click();
    await Promise.resolve();
    flushUpdates(page);
    await expectNoAxeViolations(page);

    observer.resize(bar, 320);
    flushUpdates(page);
    root.querySelector<HTMLElement>(".summary")?.click();
    flushUpdates(page);
    root.querySelector<HTMLElement>(".add")?.click();
    flushUpdates(page);
    expect(root.querySelector("dialog")?.open).toBe(true);

    await expectNoAxeViolations(page);
    root.querySelector("dialog")?.close();
    observer.uninstall();
  });

  it("stays accessible with its settings menu, closed and open", async () => {
    const page = drawPage(
      html`<ds-data-views-table
        id="machines"
        label="Machines"
        settings
        .provider=${createStoryProvider()}
        .columns=${columns}
      ></ds-data-views-table>`,
    );
    await expectNoAxeViolations(page);

    page
      .querySelector("ds-data-views-table")
      ?.shadowRoot?.querySelector("ds-data-table-settings-menu")
      ?.shadowRoot?.querySelector("button")
      ?.click();
    await Promise.resolve();
    flushUpdates(page);

    await expectNoAxeViolations(page);
  });

  it("draws an accessible action bar over a selection, with the page's own action and indicator", async () => {
    const page = drawPage(
      html`<ds-data-views
          .provider=${createStoryProvider({
            prepare: ({ store }) => store.selection.add(["m-01", "m-02"]),
          })}
          ><ds-data-views-action-bar
            ><button slot="actions" type="button">Archive</button
            ></ds-data-views-action-bar
          ><ds-data-views-action-bar label="The same selection"
            ><span slot="indicator" role="status">Two machines</span
            ></ds-data-views-action-bar
          ></ds-data-views
        >`,
    );

    await expectNoAxeViolations(page);
  });

  it("draws accessible saved views, at rest and with the dialog that names a view open", async () => {
    const page = drawPage(
      html`<ds-data-views
        .provider=${createStoryProvider({ views: createStandInViewStore() })}
        ><ds-data-views-saved-views></ds-data-views-saved-views
      ></ds-data-views>`,
    );
    await new Promise((done) => setTimeout(done));
    flushUpdates(page);
    await expectNoAxeViolations(page);

    const root = page.querySelector("ds-data-views-saved-views")?.shadowRoot;
    root?.querySelector<HTMLElement>('button[data-control="save-as"]')?.click();
    flushUpdates(page);
    expect(root?.querySelector("dialog")?.open).toBe(true);

    await expectNoAxeViolations(page);
    root?.querySelector("dialog")?.close();
  });

  it("stays accessible as a virtualized table, which says how many rows there are", async () => {
    const page = drawPage(
      html`<ds-data-views-table
        label="Machines"
        selectable
        .provider=${createStoryProvider()}
        .columns=${columns}
        .virtualization=${virtualizeRows({ estimatedRowHeight: 24 })}
      ></ds-data-views-table>`,
    );

    await expectNoAxeViolations(page);
  });

  it("draws an accessible sort panel, with terms and with none", async () => {
    const page = drawPage(
      html`<ds-data-views
          .provider=${createStoryProvider({
            prepare: ({ store }) =>
              store.query.setSort([
                { field: "status", direction: "asc" },
                { field: "cores", direction: "desc" },
              ]),
          })}
          ><ds-data-views-sort-panel></ds-data-views-sort-panel
        ></ds-data-views
        ><ds-data-views .provider=${createStoryProvider()}
          ><ds-data-views-sort-panel
            label="Order of the machines"
          ></ds-data-views-sort-panel
        ></ds-data-views>`,
    );

    await expectNoAxeViolations(page);
  });

  it("stays accessible with no rows, and over an address", async () => {
    const provider = createStoryProvider({
      source: createEmptySource,
      navigation: createAddressedNavigation(),
    });

    const page = drawPage(
      html`<ds-data-views-table
          label="Machines"
          .provider=${provider}
          .columns=${columns}
        ></ds-data-views-table
        ><ds-data-views-pagination
          .provider=${provider}
        ></ds-data-views-pagination>`,
    );

    await expectNoAxeViolations(page);
  });
});
