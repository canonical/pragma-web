import { nothing, render } from "lit";
import { onTestFinished } from "vitest";
import flushUpdates from "./flushUpdates.js";

/**
 * Draw a template in the document for one test, with every element in it
 * drawn before it returns, and take it away as the test ends.
 *
 * @param template - What Lit draws: the page under test.
 * @returns What holds the page.
 * @note Impure: adds to the document, and removes it as the test ends.
 */
export default function drawPage(template: unknown): HTMLElement {
  const container = document.createElement("div");
  document.body.append(container);
  onTestFinished(() => {
    render(nothing, container);
    container.remove();
  });
  render(template, container);
  flushUpdates(container);
  return container;
}
