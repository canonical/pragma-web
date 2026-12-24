import type { Snippet } from "svelte";
import type { Condition } from "../../common/ConditionMark/index.js";
import type { NativeProps } from "../../types.js";

/** One word of a filter. */
export type FilterOptionsOption = {
  readonly value: string;
  readonly label: string;
  /** Where choosing the word leads; without one it is a button. */
  readonly href?: string | undefined;
  /** Whether the query holds the word's condition. */
  readonly current: boolean;
  /** The word's name while its value is excluded. */
  readonly excludedLabel?: string | undefined;
  /** How many records the word finds, in words. */
  readonly count?: string | undefined;
  /** Chooses the word, in place of following a plain click. */
  readonly onselect?: (() => void) | undefined;
};

/** Props of the filter options; the rest reach their outer `div`. */
export type FilterOptionsProps = {
  /** The filter's name. */
  label: string | Snippet;
  /** The words, in order. */
  options: readonly FilterOptionsOption[];
  /** Whether several words apply at once. */
  multiple?: boolean | undefined;
  /** What the applied clause asserts; its mark shows beside the name. */
  condition?: Condition | undefined;
  /** The words for what applies, carried by the group's name. */
  appliedLabel?: string | undefined;
} & NativeProps<"div", "label" | "role">;

/** Props of the grid of filters; the rest reach its `div`. */
export type FilterOptionsGridProps = {
  /** The filters, one per line. */
  children: Snippet;
} & NativeProps<"div">;
