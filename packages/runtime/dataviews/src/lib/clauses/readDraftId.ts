import { DRAFT_ID } from "./constants.js";
import type { QueryBarDraft } from "./types.js";

/**
 * The id of the chip a draft stands in: the edited clause's, or the chip
 * being built. Pure.
 *
 * @param draft - The draft.
 * @returns The chip's id, which prefixes its roving items.
 *
 * @experimental Pre-release: the whole surface is still settling, and this
 * name may change or move before the first release.
 */
export default function readDraftId(draft: QueryBarDraft): string {
  return draft.origin?.id ?? DRAFT_ID;
}
