import flushUpdates from "./flushUpdates.js";

/**
 * Draw every element that waits, let run what waits for the end of a drawing,
 * and draw what that changed: an element that observes, or draws its
 * controls, once its first drawing is done has done it when this returns.
 *
 * @param page - What holds the page.
 * @note Impure: runs the pending update of each element.
 */
export default async function settlePage(page: ParentNode): Promise<void> {
  flushUpdates(page);
  await new Promise((done) => setTimeout(done));
  flushUpdates(page);
}
