import type { QueryClause } from "../clauses/index.js";
import type { QueryBarClause } from "./types.js";

/**
 * The session's item a clause's tab stop rests on: its chip, or the remove
 * control of a refused one, whose words nobody can edit. Pure.
 *
 * @param clause - The clause.
 * @returns The item.
 */
export default function readStopItem({
  kind,
  id,
}: Pick<QueryBarClause | QueryClause, "kind" | "id">): string {
  return kind === "refused" ? `${id}:remove` : id;
}
