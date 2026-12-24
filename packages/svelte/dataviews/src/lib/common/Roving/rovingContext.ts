import { createContext } from "svelte";

/**
 * The one tab stop of a composite, such as the chips and the entry of a
 * query input's toolbar, as `[get, set, has]`. The host owns the stop: it
 * says which control holds it, and moves focus there.
 */
const rovingContext = createContext<{
  /** The `data-control` of the control that holds the tab stop. */
  readonly activeItem: string;
}>();

export default rovingContext;
