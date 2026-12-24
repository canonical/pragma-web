import type { NavigationAdapter, Source } from "@canonical/dataviews-core";
import type { Machine } from "@canonical/dataviews-core/testing";
import { html, type TemplateResult } from "lit";
import "../../lib/elements/DataViews/index.js";
import "../../lib/elements/DataViewsFilters/index.js";
import "../../lib/elements/DataViewsPagination/index.js";
import "../../lib/elements/DataViewsSearch/index.js";
import "../../lib/elements/DataViewsTable/index.js";
import type { StoryWords } from "../types.js";
import useStoryProvider from "../useStoryProvider.js";
import {
  SERVER_BACKED_COLUMNS,
  SERVER_BACKED_FACETS,
  SERVER_BACKED_PARTS,
} from "./constants.js";

/** How one server-backed screen is set up. Read once, when it mounts. */
type ServerBacked = {
  /** The source reaching the endpoint, built once for the screen. */
  readonly source: () => Source<Machine>;
  /** Where the applied query lives; in the provider alone by default. */
  readonly navigation?: NavigationAdapter | undefined;
};

/**
 * The screen the server-backed stories draw: search, filters, the sortable
 * table and its pagination over one provider whose source reaches a mock
 * endpoint, asking it for the status and cores facets. The page holds five
 * machines, so paging reaches the endpoint too. Its root speaks `messages`
 * when given. Story-only, and called from a story's render, where
 * Storybook's hooks run.
 *
 * @param words - The words the story's root speaks.
 * @param setup - The source, and where the query lives.
 * @returns The root and its parts.
 */
export default function renderServerBacked(
  { messages }: StoryWords,
  { source, navigation }: ServerBacked,
): TemplateResult {
  const provider = useStoryProvider({
    source,
    query: "page=1&size=5",
    navigation,
    facets: SERVER_BACKED_FACETS,
  });
  return html`<ds-data-views .provider=${provider} .messages=${messages}
    ><ds-data-views-search
      label=${SERVER_BACKED_PARTS.searchLabel}
    ></ds-data-views-search
    ><ds-data-views-filters></ds-data-views-filters
    ><ds-data-views-table
      label=${SERVER_BACKED_PARTS.tableLabel}
      .columns=${SERVER_BACKED_COLUMNS}
    ></ds-data-views-table
    ><ds-data-views-pagination
      .sizes=${SERVER_BACKED_PARTS.sizes}
    ></ds-data-views-pagination
  ></ds-data-views>`;
}
