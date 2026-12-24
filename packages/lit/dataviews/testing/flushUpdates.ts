/** An element of Lit's that waits to draw, and can be made to draw now. */
type Waiting = Element & {
  readonly isUpdatePending: true;
  readonly performUpdate: () => void;
};

const isWaiting = (element: Element): element is Waiting =>
  "isUpdatePending" in element &&
  element.isUpdatePending === true &&
  "performUpdate" in element;

/** Every element under a root, through each shadow root, in tree order. */
function* listDeep(root: ParentNode): Generator<Element> {
  for (const element of root.querySelectorAll("*")) {
    yield element;
    if (element.shadowRoot !== null) {
      yield* listDeep(element.shadowRoot);
    }
  }
}

/** How often a page may ask to draw again before it is taken for a loop. */
const ROUNDS = 20;

/**
 * Draw every element that waits for its microtask, now, the nested ones too,
 * until none waits: what a test did is on the page before its next step.
 *
 * @param container - What holds the page.
 * @throws When the page never stops asking to draw.
 * @note Impure: runs the pending update of each element.
 */
export default function flushUpdates(container: ParentNode): void {
  for (let round = 0; round < ROUNDS; round += 1) {
    const waiting = [...listDeep(container)].filter(isWaiting);
    if (waiting.length === 0) {
      return;
    }
    for (const element of waiting) {
      element.performUpdate();
    }
  }
  throw new Error("the page never stops drawing");
}
