/**
 * What a server sends for the filters' stories without scripts. Run in
 * Node, as Storybook is built, and imported by the stories as text.
 */
import {
  createArraySource,
  createDataViewsProvider,
  createRequestNavigation,
} from "@canonical/dataviews-core";
import {
  spareMachineCollection,
  spareMachines,
} from "@canonical/dataviews-core/testing";
import { render } from "@lit-labs/ssr";
import { collectResultSync } from "@lit-labs/ssr/lib/render-result.js";
import { html } from "lit";
import { connectDataViews } from "../../server/index.js";
import "../DataViews/index.js";
import "./index.js";

connectDataViews();

/** The query both pages stand on: a clause on each operator. */
const QUERY =
  "name__notContains=db&owner__isSet=false&memory__gte=8+GiB&tags=ex-gpu&tags__isAny__1=ex-nvme";

/** The spare machines' filters, as a server draws them. */
const draw = (href?: string): string =>
  collectResultSync(
    render(
      html`<ds-data-views
        .provider=${createDataViewsProvider({
          collection: spareMachineCollection,
          source: createArraySource({
            rows: spareMachines,
            collection: spareMachineCollection,
          }),
          ...(href === undefined
            ? { initialState: { query: QUERY } }
            : { navigation: createRequestNavigation({ url: href }) }),
        })}
        ><ds-data-views-filters></ds-data-views-filters
      ></ds-data-views>`,
    ),
  );

export default {
  /** The server stands on the request's address. */
  href: draw(`https://example.test/machines?${QUERY}`),
  /** The query is in memory: nothing leads anywhere. */
  memory: draw(),
};
