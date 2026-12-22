import { type Predicate } from "../query/index.js";
import type { SourceRefusal } from "../result/index.js";
import type { SourceCapabilities } from "./types.js";
/**
 * List the refusals of a filter: one per address whose field the source
 * cannot filter, or cannot filter with that operator, however many
 * conjuncts it holds. A field declared with no operator is a field not
 * declared.
 */
export default function listFilterRefusals(declared: SourceCapabilities["filter"], filter: readonly Predicate[]): readonly SourceRefusal[];
