/**
 * What a server sends for the pagination's stories without scripts. Run in
 * Node, as Storybook is built, and imported by the stories as text.
 */

import {
  createArraySource,
  createDataViewsProvider,
  createMemoryNavigation,
  createRequestNavigation,
  type NavigationAdapter,
} from "@canonical/dataviews-core";
import {
  machineCollection,
  storyMachines,
} from "@canonical/dataviews-core/testing";
import { render } from "@lit-labs/ssr";
import { collectResultSync } from "@lit-labs/ssr/lib/render-result.js";
import { html } from "lit";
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

/** The composed table and its pagination, as a server draws them. */
const draw = (navigation: NavigationAdapter): string =>
  collectResultSync(
    render(
      html`<ds-data-views
        .provider=${createDataViewsProvider({
          collection: machineCollection,
          source: createArraySource({
            rows: storyMachines,
            collection: machineCollection,
          }),
          navigation,
        })}
        ><ds-data-views-table
          label="Machines"
          .columns=${columns}
        ></ds-data-views-table
        ><ds-data-views-pagination
          .sizes=${[5, 10, 25]}
        ></ds-data-views-pagination
      ></ds-data-views>`,
    ),
  );

export default {
  /** The server stands on the request's address. */
  href: draw(
    createRequestNavigation({
      url: `https://example.test/machines?${PAGE_TWO}`,
    }),
  ),
  /** The query is in memory: nothing leads anywhere. */
  memory: draw(createMemoryNavigation({ params: PAGE_TWO })),
};
