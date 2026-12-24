/**
 * What a server sends for the query bar's stories without scripts. Run in
 * Node, as Storybook is built, and imported by the stories as text.
 */
import {
  createArraySource,
  createDataViewsProvider,
  createRequestNavigation,
} from "@canonical/dataviews-core";
import {
  barMachineCollection,
  barMachines,
} from "@canonical/dataviews-core/testing";
import { render } from "@lit-labs/ssr";
import { collectResultSync } from "@lit-labs/ssr/lib/render-result.js";
import { html, nothing } from "lit";
import { connectDataViews } from "../../server/index.js";
import "../DataViews/index.js";
import "./index.js";
import type { DataViewsQueryBarProps } from "./types.js";

connectDataViews();

/** The query the narrow page stands on: two filter chips, a range once. */
const NARROW_QUERY = "status=deployed&memory__gte=8192&memory__lte=65536";

/** The bar over the machines, as a server draws it: at an address, or in memory. */
const draw = ({
  query,
  quickFilters,
  inlineSize,
}: {
  /** The address's query; in memory without one. */
  readonly query?: string;
  readonly quickFilters?: DataViewsQueryBarProps["quickFilters"];
  /** The width the page stands at. */
  readonly inlineSize?: string;
} = {}): string =>
  collectResultSync(
    render(
      html`<div
        style=${inlineSize === undefined ? nothing : `inline-size: ${inlineSize}`}
        ><ds-data-views
          .provider=${createDataViewsProvider({
            collection: barMachineCollection,
            source: createArraySource({
              rows: barMachines,
              collection: barMachineCollection,
              searchFields: ["hostname"],
            }),
            ...(query === undefined
              ? { initialState: { query: "status=deployed&q=web" } }
              : {
                  navigation: createRequestNavigation({
                    url: `https://example.test/machines?${query}`,
                  }),
                }),
          })}
          ><ds-data-views-query-bar
            .quickFilters=${quickFilters}
          ></ds-data-views-query-bar></ds-data-views
      ></div>`,
    ),
  );

export default {
  /** The server stands on the request's address. */
  href: draw({ query: `${NARROW_QUERY}&q=web` }),
  /** The query is in memory: nothing leads anywhere. */
  memory: draw(),
  /** The same address, at a phone's width. */
  narrowHref: draw({ query: `${NARROW_QUERY}&q=web`, inlineSize: "22.5rem" }),
  /** Quick filters beside the field, at an address. */
  quickHref: draw({
    query: "status=deployed&memory__gte=8192&q=web",
    quickFilters: ["status", "tags", "owner"],
  }),
  /** Quick filters beside the field, in memory. */
  quickMemory: draw({ quickFilters: ["status", "tags"] }),
};
