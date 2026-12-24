import Entry from "./common/Entry/Entry.svelte";
import Segment from "./common/Segment/Segment.svelte";
import Root from "./QueryChip.svelte";

/**
 * The query chip, with its parts as members: `QueryChip.Segment` and
 * `QueryChip.Entry`.
 */
export const QueryChip = Object.assign(Root, { Segment, Entry });

export type {
  QueryChipEntryProps,
  QueryChipProps,
  QueryChipSegmentProps,
} from "./types.js";
