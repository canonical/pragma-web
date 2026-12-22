import type { KeyConjunct, ReadPredicate, RecordedConjunct } from "./types.js";
/**
 * The conjuncts read so far with one key's conjunct kept among them. A set
 * operator read under a second spelling of one conjunct — `status`,
 * `status__isAny` and `status__isAny__0` — is one conjunct, holding the
 * operands of each and read from each key. A second spelling of a conjunct
 * that carries one value repeats it, and is reported and ignored. Pure.
 */
export default function recordConjunct(filter: readonly ReadPredicate[], key: string, conjunct: KeyConjunct): RecordedConjunct;
