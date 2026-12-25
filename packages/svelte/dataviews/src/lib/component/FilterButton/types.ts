import type { Snippet } from "svelte";
import type { Condition } from "../../common/ConditionMark/index.js";
import type { NativeProps } from "../../types.js";

/** A count above none always comes with its words. */
type AppliedProps =
  | { applied?: 0 | undefined; appliedLabel?: string | undefined }
  | {
      /** How many values the filter applies; 0 means none. */
      applied: number;
      /**
       * The words for the count, such as "2 applied" or "none of 2", from the
       * host's messages: the trigger's name carries them, and the badge's title.
       */
      appliedLabel: string;
    };

/** Props of the filter button; the rest reach its trigger, a `button`. */
export type FilterButtonProps = AppliedProps & {
  /** The filter's name. */
  label: string | Snippet;
  /**
   * The Condition of the applied clause, which is what it asserts. While the
   * filter applies, the trigger shows its mark before the count.
   */
  condition?: Condition | undefined;
  /** The panel's content: a checkbox list, or any control. */
  children: Snippet;
  /** Whether the panel is open; bindable, for a host that takes it over. */
  open?: boolean | undefined;
  /**
   * The panel's native toggle event, which fires however the panel opens or
   * closes: Escape, a press outside, the trigger or the host.
   */
  ontoggle?: NativeProps<"div">["ontoggle"] | undefined;
  /**
   * The id a host that moves focus knows the panel by, which the panel
   * carries as `data-control`.
   */
  panelControl?: string | undefined;
} & NativeProps<
    "button",
    | "label"
    | "ontoggle"
    | "popovertarget"
    | "popovertargetaction"
    | "aria-haspopup"
    | "aria-expanded"
    | "aria-controls"
  >;
