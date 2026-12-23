/**
 * On the server the settings are a closed popover of real links, each to the
 * page its change leads to, keeping the rest of the query: the popover opens
 * with no script. A destination draws the arrangement its change names, read by
 * a provider standing on it.
 */

import { resolveColumnArrangement } from "@canonical/dataviews-core/bindings";
import {
  buildMachine,
  createMachineProvider,
  createRecordingNavigation,
  machines,
} from "@canonical/dataviews-core/testing";
import { renderToString } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { createColumns } from "../../pattern/DataViews/common/renderers/DataTable/index.js";
import { DataViews, DataViewsTable } from "../../pattern/DataViews/index.js";
import { DataTableSettingsMenu } from "./index.js";

const columns = createColumns({
  collection: machines,
  columns: [
    { field: "name", header: "Name", hideable: false },
    { field: "status", header: "Status", sortable: true },
    { field: "cores", header: "Cores", sortable: true },
  ],
});

/** A provider over one machine, standing on `href`, or on no location. */
const createProvider = (href: string | null) =>
  createMachineProvider({
    rows: [buildMachine("m-1", "alpha")],
    ...(href === null
      ? {}
      : { navigation: createRecordingNavigation({ href }).navigation }),
  }).provider;

/** Server markup of a root, its table and the settings in it. */
const renderSettings = (href: string | null): string =>
  renderToString(
    <DataViews provider={createProvider(href)}>
      <DataViewsTable
        id="t"
        columns={columns}
        label="Machines"
        settings={<DataTableSettingsMenu />}
      />
    </DataViews>,
  );

/** The destination of each link in server markup, by its text. */
const listLinks = (markup: string): ReadonlyMap<string, URLSearchParams> =>
  new Map(
    [...markup.matchAll(/<a [^>]*href="[^"?]*\?([^"]*)"[^>]*>(.*?)<\/a>/g)].map(
      (match) => [
        (match.at(2) ?? "").replaceAll(/<[^>]*>/g, ""),
        new URLSearchParams((match.at(1) ?? "").replaceAll("&amp;", "&")),
      ],
    ),
  );

/** The headings a provider standing on a destination shows, in order. */
const listShownAt = (params: URLSearchParams): readonly string[] =>
  resolveColumnArrangement(
    "t",
    columns,
    createProvider(`/machines?${params}`).store.preferences.state.get()
      .presentation,
  )
    .filter((placed) => !placed.hidden)
    .map((placed) => String(placed.column.header));

describe("DataTableSettingsMenu SSR", () => {
  it("renders a closed popover of links keeping the query, before the menu's roles", () => {
    const markup = renderSettings("/machines?status=running&page=1&tab=a");
    expect(markup).toContain('popover="auto"');
    expect(markup).not.toContain('aria-haspopup="menu"');
    const links = listLinks(markup);
    expect([...links.keys()]).toEqual([
      "Move Name right",
      "Hide Status",
      "Move Status left",
      "Move Status right",
      "Hide Cores",
      "Move Cores left",
    ]);
    for (const params of links.values()) {
      expect(params.get("status")).toBe("running");
      expect(params.get("tab")).toBe("a");
    }
  });

  it("leads each link to the arrangement its change names", () => {
    const links = listLinks(renderSettings("/machines"));
    const expected = new Map([
      ["Move Name right", ["Status", "Name", "Cores"]],
      ["Hide Status", ["Name", "Cores"]],
      ["Move Status left", ["Status", "Name", "Cores"]],
      ["Move Status right", ["Name", "Cores", "Status"]],
      ["Hide Cores", ["Name", "Status"]],
      ["Move Cores left", ["Name", "Cores", "Status"]],
    ]);
    expect([...links.keys()]).toEqual([...expected.keys()]);
    for (const [name, params] of links) {
      expect(listShownAt(params), name).toEqual(expected.get(name));
    }
  });

  it("links the reset, once there is something to reset, to the arrangement declared", () => {
    const links = listLinks(
      renderSettings("/machines?table.t.order=cores&table.t.hidden=status"),
    );
    const reset = links.get("Reset table settings");
    expect(reset?.has("table.t.hidden")).toBe(false);
    expect(reset?.has("table.t.order")).toBe(false);
    expect(listShownAt(reset ?? new URLSearchParams())).toEqual([
      "Name",
      "Status",
      "Cores",
    ]);
    expect(links.has("Show Status")).toBe(true);
    expect(
      listLinks(renderSettings("/machines")).has("Reset table settings"),
    ).toBe(false);
  });

  it("offers no link, and a disabled button, without a location to lead to", () => {
    const markup = renderSettings(null);
    expect(markup).not.toContain("<a ");
    // The button is drawn, disabled and named, holding the cell's place.
    expect(markup).toMatch(
      /<button[^>]* disabled=""[^>]* aria-label="Table settings"/,
    );
  });
});
