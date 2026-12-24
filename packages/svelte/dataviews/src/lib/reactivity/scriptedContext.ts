import { createContext } from "svelte";

/**
 * Whether scripts have taken over, as `[get, set, has]`: set by a root, or by
 * the outermost part that asks, and read by every part inside it.
 */
const scriptedContext = createContext<{
  /**
   * False on a server and in the first drawing in a browser, which must match
   * the server's.
   */
  readonly scripted: boolean;
}>();

export default scriptedContext;
