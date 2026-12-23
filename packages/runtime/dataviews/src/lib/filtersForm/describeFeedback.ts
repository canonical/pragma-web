import type { FilterFeedback } from "../filter/index.js";
import type { DataViewsMessages } from "../messages/index.js";

/**
 * What to say beside an input, or null. An edit that does not apply leaves
 * the earlier restriction in force, so the message says that it still
 * applies: the text shown is not what filtered the results. Pure.
 *
 * @param feedback - What became of the last edit.
 * @param isStanding - Whether a restriction stands, which decides what an
 * emptied input asks for.
 * @param messages - The root's messages.
 * @returns The words, or null.
 */
export default function describeFeedback(
  feedback: FilterFeedback,
  isStanding: boolean,
  messages: Pick<DataViewsMessages, "filterIncomplete" | "filterRefused">,
): string | null {
  switch (feedback.status) {
    case "none":
    case "applied":
      return null;
    case "incomplete":
      return messages.filterIncomplete(isStanding);
    case "invalid":
      return messages.filterRefused({
        reasons: [feedback.reason],
        retained: feedback.retainsPredicate,
      });
    case "refused":
      return messages.filterRefused({
        reasons: feedback.refusals.map(({ reason }) => reason),
        retained: feedback.retainsPredicate,
      });
  }
}
