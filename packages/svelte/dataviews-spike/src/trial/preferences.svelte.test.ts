import {
  createArraySource,
  createDataViewsProvider,
  type Persistor,
} from "@canonical/dataviews-core";
import { flushSync, hydrate, unmount } from "svelte";
import { expect, it } from "vitest";
// React's own sheet, unchanged: rows are grids on `--data-table-columns`.
import "../../.stack/react/src/lib/pattern/DataViews/common/renderers/DataTable/styles.css";
import { machines, rows } from "../types/api/examples/machines.js";
import Cells from "./Cells.fixtures.svelte";
import cellsHtml from "./Cells.server.html?raw";

const persistor: Persistor = {
  readPresentation: async () => ({
    "table.machines.width.name": 300,
    "table.machines.hidden": ["label"],
  }),
  patchPresentation: async () => ({ status: "applied" }) as never,
  clearPresentation: async () => ({ status: "applied" }) as never,
  subscribe: () => () => {},
};

it("moves the columns after hydration when only the browser knows them", async () => {
  document.body.innerHTML = `<div style="inline-size: 1200px">${cellsHtml}</div>`;
  const element = document.body.firstElementChild as HTMLElement;
  const measure = () =>
    [...element.querySelectorAll<HTMLElement>("thead th")].map(
      (th) => `${th.textContent} ${Math.round(th.offsetWidth)}`,
    );
  const server = measure();
  const provider = createDataViewsProvider({
    collection: machines,
    source: createArraySource({ collection: machines, rows }),
    initialState: { query: "size=5" },
    persistor,
  });
  provider.refresh();
  const app = hydrate(Cells, { target: element, props: { provider } });
  flushSync();
  expect(measure()).toEqual(server);
  await expect.poll(() => measure().length).toBe(server.length - 1);
  // The hidden column goes, the named one widens, and every other one changes.
  const widths = (cells: string[]) =>
    cells.map((cell) => Number(cell.split(" ").at(-1)));
  expect(new Set(widths(server)).size).toBe(1);
  const [first, ...others] = widths(measure());
  expect(first).toBe(300);
  expect(others.every((width) => width !== widths(server)[0])).toBe(true);
  // One track list for every row: a cell stands under its heading.
  const lefts = (row: string) =>
    [...element.querySelectorAll(`${row} > *`)].map(
      (cell) => cell.getBoundingClientRect().left,
    );
  expect(getComputedStyle(element.querySelector("tr") as Element).display).toBe(
    "grid",
  );
  expect(lefts("tbody tr:nth-child(3)")).toEqual(lefts("thead tr"));
  unmount(app);
});
