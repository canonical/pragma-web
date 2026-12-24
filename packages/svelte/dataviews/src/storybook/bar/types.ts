import type { ComponentProps } from "svelte";
import type { DataViewsQueryBar } from "../../lib/pattern/DataViewsQueryBar/index.js";
import type { StoryWords } from "../types.js";

/** A query bar story's args: the part's props, and the words its root speaks. */
export type BarStoryArgs = ComponentProps<typeof DataViewsQueryBar> &
  StoryWords;

/** How one story's machines start. */
export type BarConfig = {
  /** The query the provider starts on, as canonical text. */
  readonly query?: string | undefined;
  /** A width that makes the chips overflow. */
  readonly inlineSize?: string | undefined;
  /** Draws a button that changes the tags from outside the bar. */
  readonly withOutsideChange?: boolean | undefined;
  /** Keeps the query in the frame's address, so Back and Forward move it. */
  readonly withHistory?: boolean | undefined;
  /** The parameters the provider's memory adapter starts on. */
  readonly params?: string | undefined;
  /** Puts each machine in one of twelve pools, a field to search in a panel. */
  readonly withPools?: boolean | undefined;
  /** The machines selected as the story opens, with an action bar over them. */
  readonly selected?: readonly string[] | undefined;
};
