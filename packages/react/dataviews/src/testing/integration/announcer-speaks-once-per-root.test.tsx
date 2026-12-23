/**
 * One announcer per root, speaking for the root that commanded: a root has
 * one polite region however many tables it places, a standalone table has
 * its own, and a second root over the same provider says nothing of the
 * first root's commands, so a shared change is never said twice. Every
 * outcome is worded by the root's messages — the ordering a sort applied,
 * each term by the heading showing it, and what orders the rows once the
 * reader states nothing.
 */

import {
  buildMachine,
  createMachineProvider,
  installFakeClock,
  installPopoverStandIn,
  machines,
} from "@canonical/dataviews-core/testing";
import { fireEvent, render, screen, within } from "@testing-library/react";
import { StrictMode } from "react";
import { renderToString } from "react-dom/server";
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import {
  declareMachineOrdering,
  elementAt,
  openMenuFrom,
  readAnnouncements,
} from "../../../testing/index.js";
import { createColumns } from "../../lib/pattern/DataViews/common/renderers/DataTable/index.js";
import {
  DataViews,
  DataViewsPagination,
  DataViewsSortPanel,
  DataViewsTable,
} from "../../lib/pattern/DataViews/index.js";
import { PaginationBar } from "../../lib/subcomponent/PaginationBar/index.js";

const columns = createColumns({
  collection: machines,
  columns: [
    { field: "name", header: "Name", sortable: true },
    { field: "status", header: "Status", sortable: true },
  ],
});

/** A provider over one machine, ordering by up to two terms. */
const createProvider = (
  defaultSort: Parameters<typeof declareMachineOrdering>[1] = [],
) =>
  createMachineProvider({
    rows: [buildMachine("m-1", "alpha")],
    capabilities: declareMachineOrdering(2, defaultSort),
  }).provider;

// What is said in one moment, and what is said in the next, is time this
// file decides rather than waits out.
beforeEach(() => {
  installFakeClock("every");
});

/** Every announcer region in the document. */
const listRegions = () => document.querySelectorAll(".ds.data-views-announcer");

/** What the regions inside one element have said, oldest first. */
const listSaidIn = (element: Element): readonly string[] =>
  Array.from(
    element.querySelectorAll(".ds.data-views-announcer > *"),
    (announcement) => announcement.textContent ?? "",
  );

describe("the announcer speaks once per root", () => {
  let uninstallPopovers: () => void;
  beforeAll(() => {
    uninstallPopovers = installPopoverStandIn();
  });
  afterAll(() => {
    uninstallPopovers();
  });

  it("gives a root one region, however many tables it places, and a standalone table its own", () => {
    const provider = createProvider();
    render(
      <>
        <DataViews provider={provider}>
          <DataViewsTable id="t" columns={columns} label="First" />
          <DataViewsTable
            id="t"
            columns={columns}
            label="Second"
            footer={<DataViewsPagination />}
          />
        </DataViews>
        <DataViewsTable
          id="t"
          provider={provider}
          columns={columns}
          label="Alone"
        />
      </>,
    );
    expect(listRegions()).toHaveLength(2);
  });

  it("puts a standalone table's region in its frame, after its footer, the page's only one", () => {
    const provider = createProvider();
    render(
      <DataViewsTable
        provider={provider}
        columns={columns}
        label="Alone"
        footer={<PaginationBar provider={provider} />}
      />,
    );
    const regions = Array.from(listRegions());
    expect(regions).toHaveLength(1);
    const region = elementAt(regions, 0);
    expect(region.parentElement).toHaveClass("ds", "data-table");
    expect(region.previousElementSibling).toHaveClass("footer");
  });

  it("says a sort in the root that commanded it, and nothing in a second root over the provider", async () => {
    const provider = createProvider();
    render(
      <>
        <section aria-label="First root">
          <DataViews provider={provider}>
            <DataViewsTable id="t" columns={columns} label="First" />
          </DataViews>
        </section>
        <section aria-label="Second root">
          <DataViews provider={provider}>
            <DataViewsTable id="t" columns={columns} label="Second" />
          </DataViews>
        </section>
      </>,
    );
    const first = screen.getByRole("region", { name: "First root" });
    const second = screen.getByRole("region", { name: "Second root" });
    fireEvent.click(within(first).getByRole("button", { name: "Name" }));
    await readAnnouncements();
    expect(listSaidIn(first)).toEqual(["Sorted by name, ascending."]);
    expect(listSaidIn(second)).toEqual([]);
    // Both tables show the shared ordering; only one said it.
    expect(
      within(second).getByRole("columnheader", { name: "Name" }),
    ).toHaveAttribute("aria-sort", "ascending");
  });

  it("says a column hidden once, in the root that hid it, though both roots' tables lose it", async () => {
    const provider = createProvider();
    render(
      <>
        <section aria-label="First root">
          <DataViews provider={provider}>
            <DataViewsTable id="t" columns={columns} label="First" />
          </DataViews>
        </section>
        <section aria-label="Second root">
          <DataViews provider={provider}>
            <DataViewsTable id="t" columns={columns} label="Second" />
          </DataViews>
        </section>
      </>,
    );
    const first = screen.getByRole("region", { name: "First root" });
    const second = screen.getByRole("region", { name: "Second root" });
    await openMenuFrom(
      within(first).getByRole("button", { name: "Column options for Status" }),
    );
    fireEvent.click(screen.getByRole("menuitem", { name: "Hide column" }));
    expect(await readAnnouncements()).toEqual(["Status hidden"]);
    expect(listSaidIn(first)).toEqual(["Status hidden"]);
    expect(
      within(second).queryByRole("columnheader", { name: "Status" }),
    ).toBeNull();
  });

  it("says a sort panel's move in its own root, and nothing in the other", async () => {
    const provider = createProvider();
    provider.store.query.setSort([
      { field: "name", direction: "asc" },
      { field: "status", direction: "desc" },
    ]);
    render(
      <>
        <section aria-label="First root">
          <DataViews provider={provider}>
            <DataViewsSortPanel />
          </DataViews>
        </section>
        <section aria-label="Second root">
          <DataViews provider={provider}>
            <DataViewsSortPanel />
          </DataViews>
        </section>
      </>,
    );
    const first = screen.getByRole("region", { name: "First root" });
    const second = screen.getByRole("region", { name: "Second root" });
    const panel = within(first).getByRole("region", { name: "Sort" });
    fireEvent.click(
      within(elementAt(within(panel).getAllByRole("listitem"), 1)).getByRole(
        "button",
        { name: "Move up" },
      ),
    );
    await readAnnouncements();
    expect(listSaidIn(first)).toEqual([
      "Sorted by status, descending; then name, ascending.",
    ]);
    expect(listSaidIn(second)).toEqual([]);
  });

  it("leaves one region after StrictMode's rehearsal mount, speaking once", async () => {
    const provider = createProvider();
    render(
      <StrictMode>
        <DataViews provider={provider}>
          <DataViewsTable id="t" columns={columns} label="Machines" />
        </DataViews>
      </StrictMode>,
    );
    expect(listRegions()).toHaveLength(1);
    fireEvent.click(screen.getByRole("button", { name: "Name" }));
    expect(await readAnnouncements()).toEqual(["Sorted by name, ascending."]);
  });

  it("renders the root's region on a server, empty, once", () => {
    const provider = createProvider();
    const html = renderToString(
      <DataViews provider={provider}>
        <DataViewsTable id="t" columns={columns} label="Machines" />
      </DataViews>,
    );
    expect(html.match(/class="ds data-views-announcer"/g)).toHaveLength(1);
    expect(html).toContain(
      '<div class="ds data-views-announcer" aria-live="polite" aria-relevant="additions"></div>',
    );
  });

  it("says each term of a further ordering, each by the heading showing it", async () => {
    const provider = createProvider();
    render(
      <DataViewsTable
        id="t"
        provider={provider}
        columns={columns}
        label="Machines"
      />,
    );
    fireEvent.click(screen.getByRole("button", { name: "Name" }));
    fireEvent.click(screen.getByRole("button", { name: "Status" }), {
      shiftKey: true,
    });
    // Said in one moment, spoken as one announcement: the ordering as it
    // stands, not as it passed through.
    expect(await readAnnouncements()).toEqual([
      "Sorted by name, ascending; then status, ascending.",
    ]);
  });

  it("says the source's own order once the reader states nothing, by a field no column shows", async () => {
    const provider = createProvider([{ field: "cores", direction: "desc" }]);
    render(
      <DataViewsTable
        id="t"
        provider={provider}
        columns={columns}
        label="Machines"
      />,
    );
    for (const _press of [1, 2, 3]) {
      fireEvent.click(screen.getByRole("button", { name: "Name" }));
      await readAnnouncements();
    }
    expect((await readAnnouncements()).at(-1)).toBe(
      "Sorted by the source's own order: cores, descending.",
    );
  });

  it("says that nothing orders the rows where the source documents no order", async () => {
    const provider = createProvider();
    render(
      <DataViewsTable
        id="t"
        provider={provider}
        columns={columns}
        label="Machines"
      />,
    );
    for (const _press of [1, 2, 3]) {
      fireEvent.click(screen.getByRole("button", { name: "Name" }));
      await readAnnouncements();
    }
    expect((await readAnnouncements()).at(-1)).toBe(
      "Not sorted: the source documents no order.",
    );
  });

  it("speaks a heading drawn as an element as it is drawn", async () => {
    const provider = createProvider();
    render(
      <DataViewsTable
        id="t"
        provider={provider}
        columns={createColumns({
          collection: machines,
          columns: [
            { field: "name", header: "Name" },
            {
              field: "status",
              header: <abbr title="Status">St</abbr>,
            },
          ],
        })}
        label="Machines"
      />,
    );
    await openMenuFrom(
      screen.getByRole("button", { name: "Column options for St" }),
    );
    fireEvent.click(screen.getByRole("menuitem", { name: "Hide column" }));
    expect(await readAnnouncements()).toEqual(["St hidden"]);
    expect(
      document.querySelector(".ds.data-views-announcer abbr"),
    ).toHaveAttribute("title", "Status");
  });

  it("words what it says in the root's messages", async () => {
    const provider = createProvider();
    render(
      <DataViews
        provider={provider}
        messages={{
          sortTerm: ({ name }) => name,
          sortApplied: (terms) => `Trié par ${terms.join(", ")}`,
        }}
      >
        <DataViewsTable id="t" columns={columns} label="Machines" />
      </DataViews>,
    );
    fireEvent.click(screen.getByRole("button", { name: "Name" }));
    expect(await readAnnouncements()).toEqual(["Trié par name"]);
  });
});
