/**
 * What one root says through its live region: the words waiting, the words
 * showing, and the handle that takes them.
 */

import type { ReadonlyChannel } from "../observable/index.js";

/** What an outcome stands for: a later one under it replaces one waiting. */
type AnnouncerTopic = "ordering" | "sort-refusal";

/** What was said in one moment. */
type Announcement<TWords> = {
  readonly id: number;
  readonly words: readonly (TWords | string)[];
};

/**
 * One root's announcer without its live region: what to say, joined within a
 * moment and cleared after it was read. The binding draws `state`.
 * It always takes text, which is all a machine says; a binding whose column
 * headings may be nodes adds those.
 *
 * @experimental Pre-release: the whole surface is still settling, and this
 * name may change or move before the first release.
 */
export type Announcer<TWords = string> = {
  readonly state: ReadonlyChannel<readonly Announcement<TWords>[]>;
  readonly announce: (words: TWords | string, topic?: AnnouncerTopic) => void;
  /** Its stop drops what waits, what shows, and every timer. */
  readonly observe: () => () => void;
};
