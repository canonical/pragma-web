import type { QueryContradiction } from "../clauses/index.js";

/**
 * A contradiction's id, stable while it stands. Pure.
 *
 * @param contradiction - The contradiction.
 * @returns The id its notice has.
 */
export default function readContradictionId({
  field,
  kind,
}: QueryContradiction): string {
  return `${field}__${kind}`;
}
