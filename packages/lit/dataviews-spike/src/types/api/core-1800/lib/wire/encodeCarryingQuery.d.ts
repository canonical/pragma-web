import type { CarryingEncodeConfig } from "./types.js";
/**
 * Write one query and its window as URL parameters, as `encodeQuery` does,
 * keeping a followed link's refused clauses where they stood: a carried
 * conjunct keeps its keys, and loses the values the destination no longer
 * applies.
 */
export default function encodeCarryingQuery(config: CarryingEncodeConfig): URLSearchParams;
