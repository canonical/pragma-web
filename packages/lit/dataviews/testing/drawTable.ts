import type {
  AnyDataViewsProvider,
  DisplayStatus,
} from "@canonical/dataviews-core";
import { html, nothing } from "lit";
import type { DeclaredColumns } from "../src/index.js";
import type DataViewsTable from "../src/lib/elements/DataViewsTable/DataViewsTable.js";
import "../src/lib/elements/DataViewsTable/index.js";
import type { Renderable } from "../src/lib/types.js";
import drawPage from "./drawPage.js";

/** What a test gives the table it draws. */
type TableSetup = {
  readonly provider: AnyDataViewsProvider;
  readonly columns: DeclaredColumns<never> | undefined;
  readonly label?: string | undefined;
  readonly id?: string | undefined;
  readonly selectable?: boolean | undefined;
  readonly getRowLabel?: ((record: never, rowId: string) => string) | undefined;
  readonly renderStatus?: ((status: DisplayStatus) => Renderable) | undefined;
};

/** The table a test drew, and where its parts are. */
type DrawnTable = {
  readonly page: HTMLElement;
  readonly element: DataViewsTable;
  /** The table's shadow root, where everything it draws is. */
  readonly root: ShadowRoot;
  /** The text of each body row's cells, row by row. */
  readonly readRows: () => string[][];
};

/**
 * Draw one table over a provider of its own, for one test, and hand back its
 * element and its shadow root.
 *
 * @param setup - The table's properties; its name is "Machines" by default.
 * @returns The table drawn.
 * @note Impure: adds to the document, and removes it as the test ends.
 */
export default function drawTable({
  provider,
  columns,
  label = "Machines",
  id,
  selectable = false,
  getRowLabel,
  renderStatus,
}: TableSetup): DrawnTable {
  const page = drawPage(
    html`<ds-data-views-table
      id=${id ?? nothing}
      label=${label}
      ?selectable=${selectable}
      .provider=${provider}
      .columns=${columns}
      .getRowLabel=${getRowLabel}
      .renderStatus=${renderStatus}
    ></ds-data-views-table>`,
  );
  const element = page.querySelector("ds-data-views-table");
  const root = element?.shadowRoot;
  if (element == null || root == null) {
    throw new Error("expected the table");
  }
  return {
    page,
    element,
    root,
    readRows: () =>
      [...root.querySelectorAll("tbody tr")].map((row) =>
        [...row.querySelectorAll("th, td")].map(
          (cell) => cell.textContent?.trim() ?? "",
        ),
      ),
  };
}
