import type { ReactElement } from "react";
import { useDataViewsRoot } from "../../../../pattern/DataViews/hooks/index.js";
import { ScopedDataTimeline } from "../../../DataTimeline/index.js";
import type { DataViewsTimelineProps } from "./types.js";

/**
 * The collection's records as a timeline, bound to the enclosing root's
 * provider, words and names, so a timeline and a table in one root share one
 * query, one set of rows and one selection, and the root's query bar and sort
 * panel filter and order both. Throws outside a root.
 *
 * Not exported from the package root: a work-in-progress spike, imported from
 * its own module until it is admitted.
 *
 * @implements ds:global.pattern.timeline
 *
 * @experimental Pre-release: a work-in-progress spike, not admitted to the
 * package root; its shape may change or it may be withdrawn.
 */
export default function DataViewsTimeline(
  props: DataViewsTimelineProps,
): ReactElement {
  const { provider, messages, names } = useDataViewsRoot("DataViewsTimeline");
  return (
    <ScopedDataTimeline
      {...props}
      provider={provider}
      messages={messages}
      names={names}
    />
  );
}
