/** Every element drawn inside another, in the order it is drawn. */
export default function* listFlat(part: Element): Generator<Element> {
  const assigned =
    part instanceof HTMLSlotElement ? part.assignedElements() : [];
  const children =
    assigned.length > 0 ? assigned : (part.shadowRoot ?? part).children;
  for (const child of children) {
    yield child;
    yield* listFlat(child);
  }
}
