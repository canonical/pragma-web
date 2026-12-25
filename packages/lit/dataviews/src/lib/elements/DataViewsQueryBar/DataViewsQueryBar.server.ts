/**
 * What a server sends for the query bar's stories without scripts. Run in
 * Node, as Storybook is built, and imported by the stories as text; and in
 * a Worker, for a page a reader's link or form leads to.
 */
import {
  createArraySource,
  createDataViewsProvider,
  createRequestNavigation,
  type DataViewsMessages,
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
import { NARROW_QUERY } from "../../../storybook/bar/constants.js";
import "./index.js";
import type { DataViewsQueryBarProps } from "./types.js";

connectDataViews();

/** What a page is drawn from. */
type Page = DataViewsQueryBarProps & {
  /** The words the page's root speaks. */
  readonly messages?: Partial<DataViewsMessages>;
  /** The address's query; the bar stands in memory without one. */
  readonly query?: string;
  /** The width the page stands at. */
  readonly inlineSize?: string;
};

/** Each page of the stories, as it stands until something else is asked. */
const PAGES = {
  /** The server stands on the request's address. */
  href: { query: `${NARROW_QUERY}&q=web` },
  /** The query is in memory: nothing leads anywhere. */
  memory: {},
  /** The same address, at a phone's width. */
  narrowHref: { query: `${NARROW_QUERY}&q=web`, inlineSize: "22.5rem" },
  /** Quick filters beside the field, at an address. */
  quickHref: {
    query: "status=deployed&memory__gte=8192&q=web",
    quickFilters: ["status", "tags", "owner"],
  },
  /** Quick filters beside the field, in memory. */
  quickMemory: { quickFilters: ["status", "tags"] },
} satisfies Readonly<Record<string, Page>>;

/**
 * Draw one page's bar over the machines, as a server draws it.
 *
 * @param name - The page.
 * @param asked - What stands in place of the page's own: the query of
 * another address, or a property a story was given. A page in memory has no
 * address, and reads no query.
 * @returns The page's markup.
 */
export const draw = (name: keyof typeof PAGES, asked: Page = {}): string => {
  const page: Page = PAGES[name];
  const { inlineSize, label, messages, presets, quickFilters, query } = {
    ...page,
    ...asked,
  };
  return collectResultSync(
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
            ...(page.query === undefined
              ? { initialState: { query: "status=deployed&q=web" } }
              : {
                  navigation: createRequestNavigation({
                    url: `https://example.test/machines?${query}`,
                  }),
                }),
          })}
          .messages=${messages}
          ><ds-data-views-query-bar
            label=${label ?? nothing}
            .quickFilters=${quickFilters}
            .presets=${presets}
          ></ds-data-views-query-bar></ds-data-views
      ></div>`,
    ),
  );
};

export default {
  href: draw("href"),
  memory: draw("memory"),
  narrowHref: draw("narrowHref"),
  quickHref: draw("quickHref"),
  quickMemory: draw("quickMemory"),
};
