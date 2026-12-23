import listFlatChildren from "./listFlatChildren.js";

/** Every element drawn inside another, in the order it is drawn. */
export default function* listFlat(element: Element): Generator<Element> {
  for (const child of listFlatChildren(element)) {
    yield child;
    yield* listFlat(child);
  }
}
