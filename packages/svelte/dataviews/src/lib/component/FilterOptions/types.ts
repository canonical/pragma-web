import type { Snippet } from "svelte";
import type { Condition } from "../../common/ConditionMark/index.js";
import type { NativeProps } from "../../types.js";

/** One word of a filter. */
export type FilterOptionsOption = {
  /** What tells the word apart from the others, unique among them. */
  readonly value: string;
  /** The word shown. */
  readonly label: string;
  /**
   * Where choosing the word leads. With one, the word is a link; without, it
   * is a button once scripts run, and plain text before.
   */
  readonly href?: string | undefined;
  /** Whether the query holds the word's condition. */
  readonly current: boolean;
  /**
   * The word's name while the query excludes its value, in the host's words,
   * such as "broken, excluded". Given, the word is excluded: it shows the
   * Exclusion mark, and its name says so.
   */
  readonly excludedLabel?: string | undefined;
  /** How many records the word finds, in words, shown after it. */
  readonly count?: string | undefined;
  /**
   * Chooses the word once scripts run. A word with an `href` calls it on a
   * plain click in place of following the address; a click for a new tab still
   * follows it.
   */
  readonly onselect?: (() => void) | undefined;
};

/** Props of the filter options; the rest reach their outer `div`. */
export type FilterOptionsProps = {
  /** The filter's name, shown before its words. */
  label: string | Snippet;
  /** The words, in order. */
  options: readonly FilterOptionsOption[];
  /**
   * Whether several words apply at once. Each button then says whether it is
   * pressed; with one word at a time, the word that applies is the current one.
   */
  multiple?: boolean | undefined;
  /**
   * The Condition of what applies to the filter, where it holds one; its mark
   * shows after the name while `appliedLabel` says what applies.
   */
  condition?: Condition | undefined;
  /**
   * The words for what applies, such as "none of 2", from the host's messages:
   * the group's name carries them after the label.
   */
  appliedLabel?: string | undefined;
} & NativeProps<"div", "label" | "role">;

/** Props of the grid of filters; the rest reach its `div`. */
export type FilterOptionsGridProps = {
  /** The filters, one per line. */
  children: Snippet;
} & NativeProps<"div">;
