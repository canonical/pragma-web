import type { LitElement } from "lit";

type Pending = Pick<LitElement, "isUpdatePending"> & {
  readonly performUpdate: () => void;
};

const isPending = (element: Element): element is Element & Pending =>
  "isUpdatePending" in element && element.isUpdatePending === true;

export function* listDeep(root: ParentNode): Generator<Element> {
  for (const element of root.querySelectorAll("*")) {
    yield element;
    if (element.shadowRoot !== null) {
      yield* listDeep(element.shadowRoot);
    }
  }
}

/** Draw every element that waits for its microtask, now. */
export default function flushUpdates(container: ParentNode): void {
  for (let round = 0; round < 20; round += 1) {
    const pending = [...listDeep(container)].filter(isPending);
    if (pending.length === 0) {
      return;
    }
    for (const element of pending) {
      element.performUpdate();
    }
  }
  throw new Error("the page never stops drawing");
}
