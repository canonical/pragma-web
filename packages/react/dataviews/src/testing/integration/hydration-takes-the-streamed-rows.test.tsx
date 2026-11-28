/**
 * A client hydrating a streamed table keeps the streamed row nodes until
 * its own source answers, with no recoverable error.
 */

import { createDataViewsProvider } from "@canonical/dataviews-core";
import { act, waitFor } from "@testing-library/react";
import type { ReactElement } from "react";
import { hydrateRoot } from "react-dom/client";
import { renderToReadableStream } from "react-dom/server";
import { describe, expect, it, onTestFinished, vi } from "vitest";
import {
  buildMachine,
  createWarmingSource,
  type MachineProvider,
  machines,
  readStreamUntil,
} from "../../../testing/index.js";
import { DataTable, type DataTableColumn, DataViews } from "../../lib/index.js";

const columns: readonly DataTableColumn[] = [{ id: "name", header: "Name" }];

const rows = [buildMachine("m-1", "alpha"), buildMachine("m-2", "beta")];

/** A standalone table, streaming its first page. */
const buildStandalonePage = (provider: MachineProvider): ReactElement => (
  <main>
    <DataTable
      provider={provider}
      columns={columns}
      label="Machines"
      selectable
      streamFirstPage
    />
  </main>
);

/** A table in a root, streaming its first page below a search. */
const buildRootedPage = (provider: MachineProvider): ReactElement => (
  <main>
    <DataViews provider={provider}>
      <DataViews.Search label="Search machines" />
      <DataViews.DataTable
        columns={columns}
        label="Machines"
        selectable
        footer={<DataViews.Pagination />}
        streamFirstPage
      />
    </DataViews>
  </main>
);

/**
 * Each page, and whether its host draws it again, with equal inputs, before
 * the client's source answers.
 */
const pages = [
  ["a standalone table", buildStandalonePage, false],
  ["a table in a root", buildRootedPage, false],
  ["a table in a root whose host draws again meanwhile", buildRootedPage, true],
] as const;

/** The first body row's selection checkbox. */
const readFirstCheckbox = (container: HTMLElement): HTMLInputElement | null =>
  container.querySelector<HTMLInputElement>("tbody input[type=checkbox]");

/** The names the table's body holds, in order. */
const listNames = (container: HTMLElement): readonly string[] =>
  [...container.querySelectorAll("tbody tr")].map(
    (row) => row.textContent ?? "",
  );

describe("hydrating a streamed table", () => {
  it.fails.each(pages)(
    "takes the rows the server streamed in %s once its own source answers",
    async (_name, page, again) => {
      const spies = (["error", "warn"] as const).map((method) =>
        vi.spyOn(console, method),
      );
      onTestFinished(() => {
        for (const spy of spies) {
          spy.mockRestore();
        }
      });
      // The server: the shell, then the rows once its cache is warm.
      const server = createWarmingSource(rows);
      const served = createDataViewsProvider({
        collection: machines,
        source: server.source,
      });
      served.refresh();
      const reader = (await renderToReadableStream(page(served))).getReader();
      // The shell leaves before the cache is warm, so the rows stream later.
      const shell = await readStreamUntil(reader, "<!--/$-->");
      server.warm();
      served.refresh();
      const html = shell + (await readStreamUntil(reader));
      expect(html).toContain('<template id="B:0">');
      expect(html).toContain('<div hidden id="S:0">');
      const container = document.createElement("div");
      container.innerHTML = html;
      document.body.append(container);
      onTestFinished(() => {
        container.remove();
      });
      // React's script puts the streamed rows in place of the shell.
      for (const script of container.querySelectorAll("script")) {
        new Function(script.textContent ?? "")();
      }
      await waitFor(() => {
        expect(listNames(container)).toEqual(["alpha", "beta"]);
      });
      const drawn = container.querySelector("tbody tr");

      // The client: the page asked for, its cache cold.
      const { source, warm } = createWarmingSource(rows);
      const provider = createDataViewsProvider({
        collection: machines,
        source,
      });
      provider.refresh();
      const recoverable = vi.fn();
      const root = await act(async () =>
        hydrateRoot(container, page(provider), {
          onRecoverableError: recoverable,
        }),
      );
      onTestFinished(() => {
        act(() => {
          root.unmount();
        });
      });
      if (again) {
        act(() => {
          root.render(page(provider));
        });
      }
      // Before its source answers, the client draws nothing over the rows,
      // and their checkboxes are the server's: disabled until scripts run.
      expect(listNames(container)).toEqual(["alpha", "beta"]);
      expect(container.querySelector("tbody tr")).toBe(drawn);
      expect(readFirstCheckbox(container)).toBeDisabled();
      await act(async () => {
        warm();
      });
      // Only a hydrated client enables them.
      await waitFor(() => {
        expect(readFirstCheckbox(container)).toBeEnabled();
      });
      expect(container.querySelector("tbody tr")).toBe(drawn);
      expect(listNames(container)).toEqual(["alpha", "beta"]);
      expect(recoverable).not.toHaveBeenCalled();
      // One realm runs both renderers here, and React's streaming server and
      // its client mark a context with the same field, which two realms never
      // share; that one note aside, the console stays silent.
      const said = spies.flatMap((spy) =>
        spy.mock.calls.map((call) => String(call.at(0))),
      );
      expect(
        said.filter(
          (message) =>
            !message.startsWith(
              "Detected multiple renderers concurrently rendering the same context provider",
            ),
        ),
      ).toEqual([]);
    },
  );
});
