import { onTestFinished } from "vitest";
import { assertInvariant } from "../../../src/lib/assertion/index.js";

/** Attach each declarative shadow root in a tree, and those inside it. */
const attachRoots = (tree: ParentNode): void => {
  for (const template of tree.querySelectorAll("template")) {
    const host = assertInvariant(template.parentElement, "a root has a host");
    const root = host.attachShadow({ mode: "open" });
    root.append(template.content);
    template.remove();
    attachRoots(root);
  }
};

/**
 * Put markup in the document for one test, with its declarative shadow
 * roots attached, one inside another too, and hand back what holds it: a
 * server's page, before scripts start over it. `innerHTML` attaches none.
 *
 * @note Impure: adds to the document, and removes it as the test ends.
 *
 * @experimental Pre-release: the whole surface is still settling, and this
 * name may change or move before the first release.
 */
export default function attachMarkup(markup: string): HTMLElement {
  const container = document.createElement("div");
  container.innerHTML = markup;
  attachRoots(container);
  document.body.append(container);
  onTestFinished(() => container.remove());
  return container;
}
