import type { SortTerm } from "../query/index.js";
import type { SourceRefusal } from "../result/index.js";
import type { SortCapabilities } from "./types.js";
/**
 * List the refusals of an ordering: one when it has more terms than the
 * source orders by, and one per term naming no sortable field. A source
 * that cannot sort at all says so once, since every term would repeat it.
 */
export default function listSortRefusals(declared: SortCapabilities, sort: readonly SortTerm[]): readonly SourceRefusal[];
