/**
 * On the server there is nothing to measure, so the table publishes its
 * declarative tracks: the baseline is aligned and the markup is
 * deterministic before any solver or observer runs. And there is nothing to
 * observe the provider: a server render starts no request.
 */

import { decodeQuery, type Persistor } from "@canonical/dataviews-core";
import { readProviderHost } from "@canonical/dataviews-core/bindings";
import {
  buildMachine,
  createMachineProvider,
  createRecordingNavigation,
  createStandInPersistor,
  type Machine,
  machines,
} from "@canonical/dataviews-core/testing";
import type { ReactElement } from "react";
import { renderToString } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import {
  declareMachineOrdering,
  deliverRows,
} from "../../../../../../../testing/index.js";
import type { DisplayFieldCellProps } from "../../../../../common/index.js";
import { DataTableSettingsMenu } from "../../../../../subcomponent/DataTableSettingsMenu/index.js";
import { createColumns } from "../DataTable/index.js";
import { DataViewsTable } from "../DataViewsTable/index.js";
import type { DeclaredColumns } from "./index.js";

const columns = createColumns({
  collection: machines,
  columns: [
    {
      field: "name",
      header: "Name",
      resizable: true,
      sizing: { kind: "flex", weight: 2, minPx: 120 },
    },
    {
      field: "status",
      header: "Status",
      sizing: { kind: "fixed", px: 80 },
    },
  ],
});

describe("DataViewsTable SSR", () => {
  it("renders the declarative tracks, the roles and the controls", () => {
    // Rows the server already holds, fed to the provider by hand: nothing
    // observes it, so nothing else would ask the source.
    // A stored width the server never reads: the tracks stay declarative.
    const readPresentation = vi.fn<Persistor["readPresentation"]>(async () => ({
      "table.t.width.name": 300,
    }));
    const heard = vi.fn<Persistor["subscribe"]>();
    const { provider } = createMachineProvider({
      persistor: createStandInPersistor({
        readPresentation,
        subscribe: heard,
      }),
    });
    const host = readProviderHost(provider);
    host.complete(host.refresh(), deliverRows([buildMachine("m-1", "alpha")]));
    const html = renderToString(
      <DataViewsTable
        id="t"
        provider={provider}
        label="Machines"
        selectable
        columns={columns}
      />,
    );
    // The data columns only: the selection track is the stylesheet's, and
    // `dense` is what sets the density channel.
    expect(html).toContain("--data-table-columns:minmax(120px, 2fr) 80px");
    expect(readPresentation).not.toHaveBeenCalled();
    expect(heard).not.toHaveBeenCalled();
    expect(html).toContain('class="table dense"');
    expect(html).toMatch(/<table[^>]* class="table dense"/);
    expect(html).toContain('aria-label="Machines"');
    // A resize handle's keys work only once scripts run, so none is sent.
    expect(html).not.toContain('role="separator"');
    expect(html).toContain('aria-label="Select all displayed items"');
    expect(html).toContain("alpha");
  });

  it("sends the frame: the table, then the announcer", () => {
    const { provider } = createMachineProvider();
    const html = renderToString(
      <DataViewsTable provider={provider} label="Machines" columns={columns} />,
    );
    expect(html).toMatch(
      /^<div class="ds data-table"><table[^>]*>.*<\/table><div class="ds data-views-announcer"[^>]*><\/div><\/div>$/s,
    );
  });

  it("draws the selection column disabled and unselected until scripts run", () => {
    const { provider } = createMachineProvider();
    const host = readProviderHost(provider);
    host.complete(host.refresh(), deliverRows([buildMachine("m-1", "alpha")]));
    const html = renderToString(
      <DataViewsTable
        id="t"
        provider={provider}
        label="Machines"
        selectable
        getRowLabel={(row) => row.name}
        columns={columns}
      />,
    );
    expect(html).not.toContain("aria-selected");
    expect(
      html.match(/<input[^>]*type="checkbox"[^>]*disabled=""/g),
    ).toHaveLength(2);
  });

  it("is a tab stop before scripts run where no control takes focus", () => {
    // No location: the checkboxes are disabled and no handle is sent.
    const { provider } = createMachineProvider();
    const html = renderToString(
      <DataViewsTable
        id="t"
        provider={provider}
        label="Machines"
        selectable
        columns={columns}
      />,
    );
    expect(html).toMatch(/<table[^>]* tabindex="0"/);
  });

  /** The table's server markup, standing on a location. */
  const renderLocated = (props: {
    readonly columns?: DeclaredColumns<Machine>;
    readonly settings?: ReactElement;
  }): string => {
    const { provider } = createMachineProvider({
      capabilities: declareMachineOrdering(3, []),
      navigation: createRecordingNavigation({ href: "/machines" }).navigation,
    });
    return renderToString(
      <DataViewsTable
        id="t"
        provider={provider}
        label="Machines"
        columns={columns}
        {...props}
      />,
    );
  };

  it.each([
    [
      "a sortable column",
      {
        columns: createColumns({
          collection: machines,
          columns: [{ field: "name", header: "Name", sortable: true }],
        }),
      },
    ],
    ["settings", { settings: <DataTableSettingsMenu /> }],
  ])("is no tab stop before scripts run with a location and %s", (_, props) => {
    expect(renderLocated(props)).toMatch(/<table[^>]* tabindex="-1"/);
  });

  it("is a tab stop before scripts run with a location and no link", () => {
    expect(renderLocated({})).toMatch(/<table[^>]* tabindex="0"/);
  });

  it("is a tab stop before scripts run with a sort and settings but no location", () => {
    const { provider } = createMachineProvider({
      capabilities: declareMachineOrdering(3, []),
    });
    const html = renderToString(
      <DataViewsTable
        id="t"
        provider={provider}
        label="Machines"
        columns={createColumns({
          collection: machines,
          columns: [{ field: "name", header: "Name", sortable: true }],
        })}
        settings={<DataTableSettingsMenu />}
      />,
    );
    expect(html).toMatch(/<table[^>]* tabindex="0"/);
  });

  it("is a tab stop before scripts run with settings of its own", () => {
    // Only the settings menu draws links; another element draws none.
    expect(renderLocated({ settings: <span>Mine</span> })).toMatch(
      /<table[^>]* tabindex="0"/,
    );
  });

  it("is a tab stop before scripts run even where a row's cell holds a link", () => {
    const Link = ({ value, rowId }: DisplayFieldCellProps) => (
      <a href={`/machines/${rowId}`}>{String(value)}</a>
    );
    const { provider } = createMachineProvider({
      rows: [buildMachine("m-1", "alpha")],
    });
    const html = renderToString(
      <DataViewsTable
        id="t"
        provider={provider}
        label="Machines"
        columns={createColumns({
          collection: machines,
          columns: [{ field: "name", header: "Name", cell: Link }],
        })}
      />,
    );
    expect(html).toContain('<a href="/machines/m-1">alpha</a>');
    // A column's own content is not guessed: at worst one stop too many.
    expect(html).toMatch(/<table[^>]* tabindex="0"/);
  });

  it("observes nothing on the server: a source that holds nothing leaves the provider idle, and is never asked", () => {
    // The table observes its provider from an effect, which a server render
    // never runs.
    const { provider, source } = createMachineProvider();
    const html = renderToString(
      <DataViewsTable
        id="t"
        provider={provider}
        label="Machines"
        columns={columns}
      />,
    );
    expect(source.calls).toHaveLength(0);
    expect(provider.store.result.state.get().outcome.status).toBe("idle");
    expect(html).toContain("Loading…");
    // Deterministic: the same idle provider renders the same markup.
    expect(
      renderToString(
        <DataViewsTable
          id="t"
          provider={provider}
          label="Machines"
          columns={columns}
        />,
      ),
    ).toBe(html);
  });

  /** Every sort link's query in server markup, on the adapter's path, entities decoded. */
  const listSortLinks = (markup: string): readonly URLSearchParams[] =>
    [...markup.matchAll(/<a href="\/machines\?([^"]*)"[^>]*class="sort"/g)].map(
      (match) =>
        new URLSearchParams((match.at(1) ?? "").replaceAll("&amp;", "&")),
    );

  it("renders each sortable header as a real link to the next ordering, from page one", () => {
    // The page the reader is on, a host parameter the grammar does not own,
    // and the query the request carries, which the provider reads when it
    // is built.
    const navigation = createRecordingNavigation({
      href: "/machines?tab=inventory&status=failed&q=al&sort=name__asc&page=3&size=25",
    }).navigation;
    const { provider } = createMachineProvider({
      navigation,
      capabilities: declareMachineOrdering(3),
    });
    const markup = renderToString(
      <DataViewsTable
        id="t"
        provider={provider}
        columns={createColumns({
          collection: machines,
          columns: [
            { field: "name", header: "Name", sortable: true },
            { field: "status", header: "Status", sortable: true },
            { field: "cores", header: "Cores" },
            // A column named apart from the field it shows links by its field.
            { id: "host", header: "Host", field: "name", sortable: true },
          ],
        })}
        label="Machines"
      />,
    );
    const links = listSortLinks(markup);
    expect(links).toHaveLength(3);
    const decoded = links.map((params) =>
      decodeQuery({ schema: machines.schema, params }),
    );
    // Name cycles from ascending to descending, as Host over the same field
    // does; Status starts ascending.
    expect(decoded.map((query) => query.slice.sort)).toEqual([
      [{ field: "name", direction: "desc" }],
      [{ field: "status", direction: "asc" }],
      [{ field: "name", direction: "desc" }],
    ]);
    for (const [at, query] of decoded.entries()) {
      expect(query.issues).toEqual([]);
      // From page one, at the size the reader chose, the rest of the query
      // and the host's own parameter kept.
      expect(query.window.page).toBe(1);
      expect(query.window.size).toBe(25);
      expect(query.slice.filter).toEqual([
        { field: "status", operator: "isAny", operands: ["failed"] },
      ]);
      expect(query.slice.search).toBe("al");
      expect(links.at(at)?.get("tab")).toBe("inventory");
    }
    // Nothing a script alone drives is offered, and one header claims the sort.
    expect(markup).not.toContain("<button");
    expect(markup).not.toContain('role="status"');
    expect(markup.match(/aria-sort=/g)).toEqual(["aria-sort="]);
    expect(markup).toContain('aria-sort="ascending"');
  });

  it("links a column the source's default orders to its first activation, ascending", () => {
    // The default is not a term of the reader's: the header shows it, and
    // its link starts the column's own cycle rather than stepping past it.
    const { provider } = createMachineProvider({
      navigation: createRecordingNavigation({ href: "/machines" }).navigation,
      capabilities: declareMachineOrdering(3, [
        { field: "name", direction: "asc" },
      ]),
    });
    const markup = renderToString(
      <DataViewsTable
        id="t"
        provider={provider}
        columns={createColumns({
          collection: machines,
          columns: [{ field: "name", header: "Name", sortable: true }],
        })}
        label="Machines"
      />,
    );
    const [link] = listSortLinks(markup);
    expect(link).toBeDefined();
    expect(
      decodeQuery({
        schema: machines.schema,
        params: link ?? new URLSearchParams(),
      }).slice.sort,
    ).toEqual([{ field: "name", direction: "asc" }]);
    expect(markup).toContain('aria-sort="ascending"');
  });

  it("renders a sortable header as its label when there is no location to link to", () => {
    const { provider } = createMachineProvider({
      rows: [buildMachine("m-1", "alpha")],
      capabilities: declareMachineOrdering(3),
    });
    const markup = renderToString(
      <DataViewsTable
        id="t"
        provider={provider}
        columns={createColumns({
          collection: machines,
          columns: [{ field: "name", header: "Name", sortable: true }],
        })}
        label="Machines"
      />,
    );
    expect(markup).not.toContain("<a ");
    expect(markup).not.toContain("<button");
    expect(markup).toContain('class="label">Name</span>');
  });

  it("draws the column order and hidden columns a followed link carries", () => {
    const { provider } = createMachineProvider({
      navigation: createRecordingNavigation({
        href: "/machines?table.t.order=status&table.t.order=name&table.t.hidden=cores",
      }).navigation,
    });
    const markup = renderToString(
      <DataViewsTable
        id="t"
        provider={provider}
        columns={createColumns({
          collection: machines,
          columns: [
            { field: "name", header: "Name" },
            { field: "status", header: "Status" },
            { field: "cores", header: "Cores" },
          ],
        })}
        label="Machines"
      />,
    );
    // Each header's label, in the order the link named, Cores hidden.
    expect(
      [...markup.matchAll(/<th [^>]*><span [^>]*class="label">([^<]*)</g)].map(
        (match) => match.at(1),
      ),
    ).toEqual(["Status", "Name"]);
  });
});
