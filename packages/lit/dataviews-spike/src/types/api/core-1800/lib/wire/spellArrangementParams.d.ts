import type { ArrangementParams } from "./types.js";
/**
 * Parameters carrying one table's arrangement in place of the one they
 * carried for it; every other parameter survives as it was.
 */
export default function spellArrangementParams(params: URLSearchParams, table: string, arrangement: ArrangementParams | null): URLSearchParams;
