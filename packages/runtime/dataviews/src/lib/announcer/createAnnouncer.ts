import { createChannel, protectChannel } from "../observable/index.js";
import type { Announcer } from "./types.js";

/** How long words wait for others said in the same moment, in milliseconds. */
const JOIN_MS = 100;

/** How long words stay, for a reader slow to reach them, in milliseconds. */
const CLEAR_MS = 7000;

/** What was said in one moment. */
type Announcement<TWords> = ReturnType<
  Announcer<TWords>["state"]["get"]
>[number];

/** Words that wait to be said, and what they stand for. */
type WaitingWords<TWords> = {
  readonly words: TWords | string;
  readonly topic: Parameters<Announcer["announce"]>[1];
};

/**
 * Create what a root says through its live region: the words of one moment
 * are joined into one announcement, the same text is said once in it, a
 * topic's later words replace those that wait, and each announcement is
 * cleared once it had time to be read. It says nothing while unobserved.
 *
 * @note Impure: holds the words and the timers that say and clear them.
 *
 * @param config - `latestOnly` shows the last announcement alone, for a
 * region that is read whole.
 * @returns The announcer, whose `state` the binding draws.
 *
 * @experimental Pre-release: the whole surface is still settling, and this
 * name may change or move before the first release.
 */
export default function createAnnouncer<TWords = string>({
  latestOnly = false,
}: {
  readonly latestOnly?: boolean | undefined;
} = {}): Announcer<TWords> {
  const said = createChannel<readonly Announcement<TWords>[]>([]);
  const timers = new Set<ReturnType<typeof setTimeout>>();
  let waiting: readonly WaitingWords<TWords>[] = [];
  let observers = 0;
  let nextId = 0;

  const runLater = (task: () => void, delay: number): void => {
    const timer = setTimeout(() => {
      timers.delete(timer);
      task();
    }, delay);
    timers.add(timer);
  };
  const speak = (): void => {
    const one = { id: nextId, words: waiting.map(({ words }) => words) };
    nextId += 1;
    waiting = [];
    said.set(latestOnly ? [one] : [...said.get(), one]);
    runLater(() => {
      const standing = said.get();
      if (standing.includes(one)) {
        said.set(standing.filter((other) => other !== one));
      }
    }, CLEAR_MS);
  };

  return {
    state: protectChannel(said),
    announce: (words, topic) => {
      if (observers === 0) return;
      const isFirst = waiting.length === 0;
      const kept =
        topic === undefined
          ? waiting
          : waiting.filter((one) => one.topic !== topic);
      const isRepeated =
        typeof words === "string" && kept.some((one) => one.words === words);
      waiting = isRepeated ? kept : [...kept, { words, topic }];
      if (isFirst) runLater(speak, JOIN_MS);
    },
    observe: () => {
      observers += 1;
      let isObserving = true;
      return () => {
        if (!isObserving) return;
        isObserving = false;
        observers -= 1;
        if (observers > 0) return;
        for (const timer of timers) clearTimeout(timer);
        timers.clear();
        waiting = [];
        if (said.get().length > 0) said.set([]);
      };
    },
  };
}
