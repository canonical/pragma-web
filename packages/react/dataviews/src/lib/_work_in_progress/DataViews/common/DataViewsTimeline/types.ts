import type { SchemaFieldDefinition } from "@canonical/dataviews-core";
import type { DataTimelineProps } from "../../../DataTimeline/index.js";

/**
 * Props of the connected timeline: the timeline's own, less the provider, the
 * words and the names, which come from the enclosing root.
 *
 * @experimental Pre-release: a work-in-progress spike, not admitted to the
 * package root; its shape may change or it may be withdrawn.
 */
export type DataViewsTimelineProps = Omit<
  DataTimelineProps<readonly SchemaFieldDefinition[]>,
  "provider" | "messages" | "labels"
>;
