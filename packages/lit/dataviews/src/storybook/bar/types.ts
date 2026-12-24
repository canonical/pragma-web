import type { DataViewsQueryBarProps } from "../../index.js";
import type { StoryWords } from "../types.js";

/** A query bar story's args: the part's properties, and its root's words. */
export type BarStoryArgs = DataViewsQueryBarProps & StoryWords;

/** How one story's machines start. */
export type BarConfig = {
  /** The query the provider starts on, as canonical text. */
  readonly query?: string;
  /** A width that makes the chips overflow, or the bar narrow. */
  readonly inlineSize?: string;
  /** Draws a button that changes the tags from outside the bar. */
  readonly withOutsideChange?: boolean;
  /** Keeps the query in the frame's address, so Back and Forward move it. */
  readonly withHistory?: boolean;
  /** The parameters the provider's memory adapter starts on. */
  readonly params?: string;
  /** Rows selected as the story starts. */
  readonly selected?: readonly string[];
  /** Puts each machine in one of twelve pools, a field to search in a panel. */
  readonly withPools?: boolean;
};
