import { render } from "lit";

/**
 * Draw a template in a container of its own, outside the document: what a
 * private template function returns, with nothing around it.
 *
 * @param template - What Lit draws.
 * @returns The container.
 */
export default function drawTemplate(template: unknown): HTMLElement {
  const container = document.createElement("div");
  render(template, container);
  return container;
}
