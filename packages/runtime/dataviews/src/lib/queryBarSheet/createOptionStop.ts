import { LIST_ID } from "./constants.js";
import type { OptionStop, WalkOption } from "./types.js";

/** The place a key moves the stop to, from its place and the last one. */
type Move = (at: number, last: number) => number;

/** The keys that move through a step's options, stopping at either end. */
const MOVES: ReadonlyMap<string, Move> = new Map<string, Move>([
  ["ArrowDown", (at, last) => Math.min(at + 1, last)],
  ["ArrowUp", (at) => Math.max(at - 1, 0)],
  ["Home", () => 0],
  ["End", (_at, last) => last],
]);

/**
 * Create the tab stop of a step's list: the one option Tab reaches, moved by
 * the keys, by the focus and by the options that come and go.
 *
 * @note Impure: holds the stop, and whether focus is in the list.
 *
 * @param listOptions - The step's options now.
 * @param onFocus - Told the control focus is to go to.
 * @returns The stop.
 */
export default function createOptionStop(
  listOptions: () => readonly WalkOption[],
  onFocus: (controlId: string) => void,
): OptionStop {
  /** The option in the tab order, and its place; null while there is none. */
  let stop: { readonly id: string; readonly place: number } | null = null;
  /** Whether focus is on the list or one of its options. */
  let isInList = false;

  const read = (): string => stop?.id ?? LIST_ID;
  const findPlace = (
    options: readonly WalkOption[],
    controlId: string | null,
  ): number => options.findIndex(({ id }) => id === controlId);
  const restAt = (options: readonly WalkOption[], place: number): void => {
    const id = options.at(place)?.id;
    stop = id === undefined ? null : { id, place };
  };
  const focusStop = (): void => {
    isInList = true;
    onFocus(read());
  };

  return {
    read,
    enter: () => {
      const options = listOptions();
      const chosen = options.findIndex(({ selected }) => selected);
      restAt(options, Math.max(chosen, 0));
      focusStop();
    },
    move: (controlId, key) => {
      const options = listOptions();
      const at = findPlace(options, controlId);
      const move = MOVES.get(key);
      if (at === -1 || move === undefined) return false;
      restAt(options, move(at, options.length - 1));
      focusStop();
      return true;
    },
    arrive: (controlId) => {
      const options = listOptions();
      const place = findPlace(options, controlId);
      isInList = place >= 0 || controlId === LIST_ID;
      if (place >= 0) restAt(options, place);
    },
    follow: () => {
      const options = listOptions();
      const before = stop;
      const place = findPlace(options, before?.id ?? null);
      // One that is gone gives its place to the option there now.
      const last = Math.max(options.length - 1, 0);
      restAt(options, place >= 0 ? place : Math.min(before?.place ?? 0, last));
      if (isInList && stop?.id !== before?.id) focusStop();
    },
    drop: () => {
      stop = null;
      isInList = false;
    },
  };
}
