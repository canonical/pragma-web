import type { QueryBarDraft } from "./types.js";

/**
 * Whether a draft edits one bound of a range chip, whose Entry takes only
 * the bound's value. Pure.
 *
 * @param draft - The draft.
 * @returns Whether it stands in a range's chip.
 *
 * @experimental Pre-release: the whole surface is still settling, and this
 * name may change or move before the first release.
 */
export default function isRangeBound(draft: QueryBarDraft): boolean {
  return (
    draft.kind === "predicate" &&
    draft.origin !== null &&
    draft.origin.id === `${draft.origin.ref.field}__range`
  );
}
