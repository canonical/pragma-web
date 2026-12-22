import type { GroupTerm } from "../query/index.js";
import type { SourceRefusal } from "../result/index.js";
import type { GroupCapabilities } from "./types.js";
/**
 * List the refusals of a grouping: one when it nests deeper than the source
 * groups, and one per level naming no groupable field. A source that cannot
 * group at all says so once.
 */
export default function listGroupRefusals(declared: GroupCapabilities, group: readonly GroupTerm[]): readonly SourceRefusal[];
