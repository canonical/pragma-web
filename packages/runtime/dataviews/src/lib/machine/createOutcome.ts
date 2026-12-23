import { readAnswerCount } from "../clauses/index.js";
import type { ReadonlyChannel } from "../observable/index.js";
import type { ResultGroupState } from "../store/index.js";
import type { CountedWords, Outcome } from "./types.js";

/** Words waiting for a result, and who says them. */
type WaitingWords = {
  readonly words: CountedWords;
  readonly say: (text: string) => void;
};

/**
 * What waits per result: a later outcome replaces it, whichever part of the
 * page it came from, since both would be counted from one result.
 */
const waiting = new WeakMap<object, WaitingWords>();

/**
 * Create what says a command's outcome with its count, once the result that
 * answers it lands: at once where nothing is pending.
 *
 * @note Impure: holds the words that wait, one per result, and says them.
 *
 * @param result - The result the count is read from.
 * @param say - Says the words, through whoever speaks for the part then.
 * @returns What says, settles and drops an outcome.
 *
 * @experimental Pre-release: the whole surface is still settling, and this
 * name may change or move before the first release.
 */
export default function createOutcome(
  result: ReadonlyChannel<ResultGroupState<object>>,
  say: (text: string) => void,
): Outcome {
  const settle = (): void => {
    const held = waiting.get(result);
    if (held === undefined) return;
    const count = readAnswerCount(result.get());
    if (count === null) return;
    waiting.delete(result);
    held.say(held.words(count));
  };
  return {
    settle,
    say: (words) => {
      waiting.set(result, { words, say });
      settle();
    },
    drop: () => {
      if (waiting.get(result)?.say === say) waiting.delete(result);
    },
  };
}
