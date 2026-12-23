import { spellCommandHref } from "../clauses/index.js";
import type { PredicateEdit } from "../query/index.js";
import type { FiltersScene } from "./types.js";

/**
 * Where a control that edits the query leads until scripts run: the address
 * of the query its edit makes, or null. Pure.
 *
 * @param scene - The query, and whether scripts ran.
 * @param edit - What the control does.
 * @returns The address, or null.
 */
export default function spellActionHref(
  { group, isScripted }: Pick<FiltersScene, "group" | "isScripted">,
  edit: PredicateEdit,
): string | null {
  return isScripted
    ? null
    : spellCommandHref(group, { kind: "editPredicates", ...edit });
}
