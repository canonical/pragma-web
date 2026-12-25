/**
 * What a server sends for the pagination's stories without scripts. Run in
 * Node, as Storybook is built, and imported by the stories as text; and in a
 * Worker, for a page a reader's link or form leads to.
 */

import {
  createArraySource,
  createDataViewsProvider,
  createMemoryNavigation,
  createRequestNavigation,
  type DataViewsMessages,
  type NavigationAdapter,
} from "@canonical/dataviews-core";
import {
  machineCollection,
  storyMachines,
} from "@canonical/dataviews-core/testing";
import { render } from "@lit-labs/ssr";
import { collectResultSync } from "@lit-labs/ssr/lib/render-result.js";
import { html, nothing } from "lit";
import { createColumns } from "../../../index.js";
import { connectDataViews } from "../../server/index.js";
import "../DataViews/index.js";
import "../DataViewsTable/index.js";
import "./index.js";

connectDataViews();

const columns = createColumns({
  collection: machineCollection,
  columns: [
    { field: "name", header: "Host" },
    { field: "status", header: "Status" },
    { field: "owner", header: "Owner" },
  ],
});

/** The query the pages stand on: page two of three. */
const PAGE_TWO = "page=2&size=5";

/** What a story may ask for in place of a page's own. */
type Asked = {
  /** The query of another address. */
  readonly query?: string;
  /** The words the page's root speaks. */
  readonly messages?: Partial<DataViewsMessages>;
  readonly label?: string;
  readonly sizes?: readonly number[];
};

/** Where each page of the stories has its query, from its canonical text. */
const PAGES = {
  /** The server stands on the request's address. */
  href: (query) =>
    createRequestNavigation({ url: `https://example.test/machines?${query}` }),
  /** The query is in memory: nothing leads anywhere, no address either. */
  memory: () => createMemoryNavigation({ params: PAGE_TWO }),
} satisfies Readonly<Record<string, (query: string) => NavigationAdapter>>;

/**
 * Draw one page's composed table and pagination, as a server draws them.
 *
 * @param name - The page.
 * @param asked - What stands in place of the page's own.
 * @returns The page's markup.
 */
export const draw = (
  name: keyof typeof PAGES,
  { query = PAGE_TWO, messages, label, sizes = [5, 10, 25] }: Asked = {},
): string =>
  collectResultSync(
    render(
      html`<ds-data-views
        .provider=${createDataViewsProvider({
          collection: machineCollection,
          source: createArraySource({
            rows: storyMachines,
            collection: machineCollection,
          }),
          navigation: PAGES[name](query),
        })}
        .messages=${messages}
        ><ds-data-views-table
          label="Machines"
          .columns=${columns}
        ></ds-data-views-table
        ><ds-data-views-pagination
          label=${label ?? nothing}
          .sizes=${sizes}
        ></ds-data-views-pagination
      ></ds-data-views>`,
    ),
  );

export default { href: draw("href"), memory: draw("memory") };
