import rootContext from "./rootContext.js";
import type { DataViewsRoot } from "./types.js";

const [readRoot, , hasRoot] = rootContext;

/**
 * The enclosing root's value, for what works only inside one. Called while a
 * component initialises, as `getContext` is.
 *
 * @param name - Who asks, for the error.
 * @returns The root's value, each member read as it changes.
 * @throws Outside a root.
 */
export default function getRoot(name: string): DataViewsRoot {
  if (!hasRoot()) {
    throw new Error(`${name} must be used inside a DataViews root`);
  }
  return readRoot();
}
