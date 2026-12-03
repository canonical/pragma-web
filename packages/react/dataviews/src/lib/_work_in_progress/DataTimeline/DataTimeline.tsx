import type {
  RowRecord,
  SchemaFieldDefinition,
} from "@canonical/dataviews-core";
import { isDataViewsProvider } from "@canonical/dataviews-core/bindings";
import type { ReactElement } from "react";
import { useLabels, useMessages } from "../../hooks/index.js";
import { ScopedDataTimeline } from "./common/index.js";
import type { DataTimelineProps } from "./types.js";
import "./styles.css";

/**
 * DataTimeline renders the records of one collection as events in time: one
 * event per record on the page, in the order the query puts them. It does not
 * fetch, filter or sort: it reads what the table reads — the query's rows, the
 * core's status, the pagination and the selection — and the query is edited
 * by the parts placed beside it, the query bar and the sort panel. Once the
 * page shows whole, its "show more" grows the store's window past the page.
 *
 * Each record is read through `mapping`, whose `dateTime` must name a `date`
 * field. Every word comes from `messages`, over English. Inside a DataViews
 * root, the connected DataViewsTimeline takes the root's provider and words.
 *
 * Not exported from the package root: a work-in-progress spike, imported from
 * its own module until it is admitted.
 *
 * @implements ds:global.pattern.timeline
 *
 * @note Impure: observes the provider, and its rows' scopes, while mounted.
 *
 * @experimental Pre-release: a work-in-progress spike, not admitted to the
 * package root; its shape may change or it may be withdrawn.
 */
export default function DataTimeline<
  TFields extends readonly SchemaFieldDefinition[],
  TRow extends object = RowRecord,
>({
  messages,
  labels,
  ...props
}: DataTimelineProps<TFields, TRow>): ReactElement {
  if (!isDataViewsProvider(props.provider)) {
    throw new Error(
      "DataTimeline requires a provider created by createDataViewsProvider",
    );
  }
  const words = useMessages({ messages });
  const names = useLabels(props.provider.collection, { labels });
  return <ScopedDataTimeline {...props} messages={words} names={names} />;
}
