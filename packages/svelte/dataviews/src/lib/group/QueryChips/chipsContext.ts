import { createContext } from "svelte";

/**
 * What holds a set of chips, as `[get, set, has]`: a chips' list, which draws
 * each chip as one of its items, or a query input, which counts the chips it
 * holds.
 */
const chipsContext = createContext<{
  /** Whether a chip is drawn as an item of a list. */
  readonly listed: boolean;
  /**
   * Count a chip, as it initialises.
   *
   * @returns What takes it away again.
   */
  readonly hold: () => () => void;
}>();

export default chipsContext;
