/** Whether a value is a plain record, compared by what it holds. */
const isPlain = (value: unknown): value is Readonly<Record<string, unknown>> =>
  typeof value === "object" &&
  value !== null &&
  Object.getPrototypeOf(value) === Object.prototype;

/** The next list, each item kept from the one it follows on from. */
const keepItems = (
  previous: readonly unknown[],
  next: readonly unknown[],
): readonly unknown[] => {
  // By id first, so an item that left moves none of those after it.
  const byId = new Map<unknown, unknown>();
  for (const item of previous) {
    if (isPlain(item) && "id" in item) byId.set(item["id"], item);
  }
  const kept = next.map((item, at) =>
    keepContent(
      isPlain(item) && byId.has(item["id"])
        ? byId.get(item["id"])
        : previous.at(at),
      item,
    ),
  );
  return kept.length === previous.length &&
    kept.every((item, at) => Object.is(item, previous.at(at)))
    ? previous
    : kept;
};

/** The next record, each member kept from the one it follows on from. */
const keepMembers = (
  previous: Readonly<Record<string, unknown>>,
  next: Readonly<Record<string, unknown>>,
): Readonly<Record<string, unknown>> => {
  const kept = Object.fromEntries(
    Object.entries(next).map(([key, member]) => [
      key,
      keepContent(previous[key], member),
    ]),
  );
  const keys = Object.keys(kept);
  return keys.length === Object.keys(previous).length &&
    keys.every((key) => key in previous && Object.is(kept[key], previous[key]))
    ? previous
    : kept;
};

/**
 * The next value, holding the previous one's objects wherever their content
 * is the same: the previous value itself when all of it is. Lists and plain
 * records are read through; anything else is compared by identity. Pure.
 *
 * @param previous - The value that stands.
 * @param next - The value read afresh.
 * @returns The next value, sharing what did not change.
 */
export default function keepContent<T>(previous: unknown, next: T): T;
export default function keepContent(previous: unknown, next: unknown): unknown {
  if (Object.is(previous, next)) return previous;
  if (Array.isArray(previous) && Array.isArray(next)) {
    return keepItems(previous, next);
  }
  return isPlain(previous) && isPlain(next)
    ? keepMembers(previous, next)
    : next;
}
