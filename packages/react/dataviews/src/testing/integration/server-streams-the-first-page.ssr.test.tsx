/**
 * A server that streams sends the table's shell before the source answers,
 * then the rows. The host asks for the page, streams, and once its data
 * library holds the page asks again, as `refresh()` reads within the call.
 * A source that answers at once streams the rows in place, as the table
 * without streaming renders them.
 */

import { createDataViewsProvider } from "@canonical/dataviews-core";
import { renderToReadableStream, renderToString } from "react-dom/server";
import { describe, expect, it } from "vitest";
import {
  buildMachine,
  createMachineProvider,
  createWarmingSource,
  type MachineProvider,
  machines,
  readStreamUntil,
} from "../../../testing/index.js";
import { DataTable, type DataTableColumn } from "../../lib/index.js";

const columns: readonly DataTableColumn[] = [{ id: "name", header: "Name" }];

const rows = [buildMachine("m-1", "alpha"), buildMachine("m-2", "beta")];

/** The table, streaming its first page, in the page that holds it. */
const renderStreamedPage = (provider: MachineProvider) => (
  <main>
    <DataTable
      provider={provider}
      columns={columns}
      label="Machines"
      streamFirstPage
    />
  </main>
);

describe("a server streaming the first page", () => {
  it.fails("sends the shell first, then the rows", async () => {
    const { source, warm } = createWarmingSource(rows);
    const provider = createDataViewsProvider({ collection: machines, source });
    provider.refresh();
    const reader = (
      await renderToReadableStream(renderStreamedPage(provider))
    ).getReader();
    // The shell: the frame, the header and the pending row, and where the
    // rows will go.
    const shell = await readStreamUntil(reader, "<!--/$-->");
    expect(shell).toContain('<template id="B:0">');
    expect(shell).toContain('class="ds data-table"');
    expect(shell).toContain(">Name<");
    expect(shell).toContain("Loading…");
    expect(shell).not.toContain("alpha");

    warm();
    provider.refresh();
    const rest = await readStreamUntil(reader);
    expect(rest).toMatch(/<div hidden id="S:0">.*alpha.*beta.*<\/div>/s);
    expect(rest).not.toContain("Loading…");
  });

  it.fails("streams the rows in place when the source answers at once", async () => {
    const { provider } = createMachineProvider({ rows });
    provider.refresh();
    const stream = await renderToReadableStream(renderStreamedPage(provider));
    await stream.allReady;
    const html = await readStreamUntil(stream.getReader());
    expect(html).toBe(
      `<main><!--$-->${renderToString(
        <DataTable provider={provider} columns={columns} label="Machines" />,
      )}<!--/$--></main>`,
    );
  });

  it("renders a pending table synchronously without the opt-in", () => {
    const { provider } = createMachineProvider();
    provider.refresh();
    const html = renderToString(
      <DataTable provider={provider} columns={columns} label="Machines" />,
    );
    expect(html).toContain("Loading…");
    expect(html).not.toContain("<!--$");
  });
});
