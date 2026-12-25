/**
 * What a server sends for the filters' stories without scripts. Run in
 * Node, as Storybook is built, and imported by the stories as text; and in a
 * Worker, for a page a reader's link or form leads to.
 */
import {
  createArraySource,
  createDataViewsProvider,
  createRequestNavigation,
  type DataViewsMessages,
  type NavigationAdapter,
} from "@canonical/dataviews-core";
import {
  spareMachineCollection,
  spareMachines,
} from "@canonical/dataviews-core/testing";
import { render } from "@lit-labs/ssr";
import { collectResultSync } from "@lit-labs/ssr/lib/render-result.js";
import { html, nothing } from "lit";
import { connectDataViews } from "../../server/index.js";
import "../DataViews/index.js";
import "./index.js";
import type { DataViewsFiltersProps } from "./types.js";

connectDataViews();

/** The query both pages stand on: a clause on each operator. */
const QUERY =
  "name__notContains=db&owner__isSet=false&memory__gte=8+GiB&tags=ex-gpu&tags__isAny__1=ex-nvme";

/** What a story may ask for in place of a page's own. */
type Asked = DataViewsFiltersProps & {
  /** The query of another address. */
  readonly query?: string;
  /** The words the page's root speaks. */
  readonly messages?: Partial<DataViewsMessages>;
};

/** Where each page of the stories has its query. */
const PAGES = {
  /** The server stands on the request's address. */
  href: (query) => ({
    navigation: createRequestNavigation({
      url: `https://example.test/machines?${query}`,
    }),
  }),
  /** The query is in memory: nothing leads anywhere, no address either. */
  memory: () => ({ initialState: { query: QUERY } }),
} satisfies Readonly<
  Record<
    string,
    (
      query: string,
    ) =>
      | { readonly navigation: NavigationAdapter }
      | { readonly initialState: { readonly query: string } }
  >
>;

/**
 * Draw one page's filters over the spare machines, as a server draws them.
 *
 * @param name - The page.
 * @param asked - What stands in place of the page's own.
 * @returns The page's markup.
 */
export const draw = (
  name: keyof typeof PAGES,
  { query = QUERY, messages, label, primary }: Asked = {},
): string =>
  collectResultSync(
    render(
      html`<ds-data-views
        .provider=${createDataViewsProvider({
          collection: spareMachineCollection,
          source: createArraySource({
            rows: spareMachines,
            collection: spareMachineCollection,
          }),
          ...PAGES[name](query),
        })}
        .messages=${messages}
        ><ds-data-views-filters
          label=${label ?? nothing}
          .primary=${primary}
        ></ds-data-views-filters
      ></ds-data-views>`,
    ),
  );

export default { href: draw("href"), memory: draw("memory") };
