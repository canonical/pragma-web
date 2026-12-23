import { onTestFinished } from "vitest";

/** Attach each declarative shadow root in a tree, and those inside it. */
const attachRoots = (tree: ParentNode): void => {
  for (const template of tree.querySelectorAll("template")) {
    const root = template.parentElement?.attachShadow({ mode: "open" });
    root?.append(template.content);
    template.remove();
    if (root !== undefined) attachRoots(root);
  }
};

/**
 * Put markup in the document for one test, with its declarative shadow
 * roots attached, one inside another too, and hand back what holds it.
 *
 * @note Impure: adds to the document, and removes it as the test ends.
 */
export default function attachMarkup(markup: string): HTMLElement {
  const container = document.createElement("div");
  container.innerHTML = markup;
  attachRoots(container);
  document.body.append(container);
  onTestFinished(() => container.remove());
  return container;
}
