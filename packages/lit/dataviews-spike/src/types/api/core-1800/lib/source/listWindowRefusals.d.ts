import type { ResultWindow } from "../query/index.js";
import type { SourceRefusal } from "../result/index.js";
import type { SourceCapabilities } from "./types.js";
/**
 * List the refusals of a window: collapsed groups a source cannot leave out
 * of a page, and a page token a source paging by number cannot follow.
 */
export default function listWindowRefusals(capabilities: SourceCapabilities, window: ResultWindow): readonly SourceRefusal[];
