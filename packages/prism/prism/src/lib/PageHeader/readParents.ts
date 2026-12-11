import type { PrismChip_node$key } from "../graphql/index.js";
import type { PageHeaderSlots } from "./types.js";

/** One parent, with the IRI that tells it apart. */
export interface Parent {
  readonly uri: string;
  readonly node: PrismChip_node$key;
}

/**
 * A thing's parents, farthest first, as many as the slots carry. Parents may
 * form a cycle, so the walk stops at the first thing it has already met,
 * the thing itself included.
 */
export default function readParents(
  uri: string,
  slots: PageHeaderSlots,
): readonly Parent[] {
  const seen = new Set([uri]);
  const parents: Parent[] = [];
  const first = slots.parent?.node;
  const second = first?._meta.slots.parent?.node;
  const third = second?._meta.slots.parent?.node;

  for (const parent of [first, second, third]) {
    if (!parent || seen.has(parent.uri)) break;

    seen.add(parent.uri);
    parents.push({ uri: parent.uri, node: parent });
  }

  return parents.reverse();
}
