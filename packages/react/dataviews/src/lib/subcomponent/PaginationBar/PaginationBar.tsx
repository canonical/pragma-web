import type {
  RowRecord,
  SchemaFieldDefinition,
} from "@canonical/dataviews-core";
import { isDataViewsProvider } from "@canonical/dataviews-core/bindings";
import type { ReactElement } from "react";
import { useLabels, useMessages } from "../../hooks/index.js";
import ScopedPaginationBar from "./ScopedPaginationBar.js";
import type { PaginationBarProps } from "./types.js";

/**
 * The pagination bar is the navigation bar anchored to the bottom of the
 * table that lets users move between pages of data. The data table
 * supports two pagination variants, offset and keyset, chosen based on the
 * backend's pagination model. Both variants share a common pagination bar
 * but differ in the controls and information they expose.
 *
 * That is the design system's description of the block; its keyset variant
 * is the core's `cursor` pagination kind. What this implementation covers:
 * the page size, which rows are on screen out of how many, and the way to
 * every other page. It takes its provider explicitly, as DataViewsTable does, so
 * a standalone table gets the same footer as a composed one, and its words
 * from `messages`, over English. It offers only
 * pages the collection can reach, and a focused control that becomes
 * unavailable hands the focus to the page select.
 *
 * At baseline every destination is real: each page the collection can reach
 * is a link the provider's encoder spelled, and the page size and the page
 * select each sit in a GET form carrying the rest of the query, so the bar
 * pages before any script runs. The enhancement intercepts a plain
 * click or a submission and moves the window in place; controls only it
 * can drive are hidden until scripting is enabled.
 *
 * `import { PaginationBar } from "@canonical/dataviews-react";`
 *
 * @implements ds:apps.subcomponent.data_table-pagination_bar
 *
 * @note Impure: observes the provider while mounted, and moves stranded
 * focus to the page select.
 *
 * @experimental Pre-release: the whole surface is still settling, and this
 * name may change or move before the first release.
 */
export default function PaginationBar<
  TFields extends readonly SchemaFieldDefinition[],
  TRow extends object = RowRecord,
>({
  messages,
  labels,
  ...props
}: PaginationBarProps<TFields, TRow>): ReactElement {
  if (!isDataViewsProvider(props.provider)) {
    throw new Error(
      "PaginationBar requires a provider created by createDataViewsProvider",
    );
  }
  const words = useMessages({ messages });
  const names = useLabels(props.provider.collection, { labels });
  return <ScopedPaginationBar {...props} messages={words} names={names} />;
}
