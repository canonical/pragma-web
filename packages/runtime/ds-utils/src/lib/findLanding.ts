/**
 * Find the item a move through a list lands on.
 *
 * The move goes `delta` items from an index, then on in the same direction
 * until an item accepts it. A move that goes round continues past an end from
 * the other one. Another stops at the end, and turns back where no item ahead
 * accepts it.
 *
 * @param items - The items moved through
 * @param isAccepted - Whether the move can land on an item
 * @param from - The index the move starts from, or one place outside the items
 *   for a move that enters them
 * @param delta - How many items to move by: backwards when negative
 * @param isRound - Whether the move goes round the ends
 * @returns The item landed on, or undefined when none accepts the move
 */
export default function findLanding<T>(
  items: readonly T[],
  isAccepted: (item: T) => boolean,
  from: number,
  delta: number,
  isRound: boolean,
): T | undefined {
  const step = delta > 0 ? 1 : -1;
  const last = items.length - 1;
  const scan = (start: number, by: number): T | undefined => {
    for (let index = start; index >= 0 && index <= last; index += by) {
      const item = items.at(index);
      if (item !== undefined && isAccepted(item)) return item;
    }
    return undefined;
  };

  const target = from + delta;
  if (isRound) {
    const start = ((target % items.length) + items.length) % items.length;
    return scan(start, step) ?? scan(step === 1 ? 0 : last, step);
  }
  const start = Math.max(0, Math.min(last, target));
  return scan(start, step) ?? scan(start, -step);
}
