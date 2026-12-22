import type { WireKey } from "./types.js";
/**
 * Split one parameter name into the segments of a filter's key: the field
 * before the first delimiter, the operator after it, and the ordinal after
 * the second. Digits with leading zeros read as their number — `__01` is
 * ordinal 1 — and anything else after the second delimiter, a further
 * delimiter included, is no ordinal. Pure: what the segments mean is the
 * reader's to decide.
 */
export default function readWireKey(key: string): WireKey;
