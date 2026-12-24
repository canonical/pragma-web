import type { Snippet } from "svelte";
import type { MouseEventHandler } from "svelte/elements";
import type { NativeProps } from "../../types.js";

/** One suggestion. */
export type QueryInputOption = {
  /** The option's id, which `onoptionselect` receives. */
  readonly id: string;
  /** The text shown. */
  readonly label: string;
  /** The spoken name when it differs from the label. */
  readonly name?: string | undefined;
  /** A hint after the label, such as a count, read as part of the name. */
  readonly hint?: string | null | undefined;
  /** Shown but never chosen. */
  readonly disabled?: boolean | undefined;
  /** The option already held: shown bold and never chosen. */
  readonly current?: boolean | undefined;
  /** Neighbours in different groups are divided by a line. */
  readonly group?: string | undefined;
};

/** A press on a control that is a link before scripts run, and a button after. */
type PressHandler = MouseEventHandler<HTMLAnchorElement | HTMLButtonElement>;

/** The clear control: absent, or named, and a button, a link or both. */
type ClearProps =
  | { onclear?: undefined; clearHref?: undefined; clearLabel?: undefined }
  | {
      /** Called by the clear control. Passing it shows the control. */
      onclear: PressHandler;
      /**
       * Makes the clear control a link to this address, so that clearing
       * works before scripts run; a click still calls `onclear`.
       */
      clearHref?: string | undefined;
      /** The clear control's accessible name. */
      clearLabel: string;
    }
  | {
      onclear?: PressHandler | undefined;
      clearHref: string;
      clearLabel: string;
    };

/** Loading always comes with its words. */
type LoadingProps =
  | { loading?: false | undefined; loadingLabel?: string | undefined }
  | {
      /** Whether the suggestions are on their way. */
      loading: true;
      /** The words announced meanwhile, such as "Loading suggestions". */
      loadingLabel: string;
    };

/**
 * Props of the query input; the rest reach its own entry, an `input`. Chips
 * need `hiddenLabel`, the words for the ones an unfocused field hides.
 */
export type QueryInputProps = ClearProps &
  LoadingProps & {
    /** The name of the entry and of its toolbar. */
    label: string;
    /** The toolbar's description: the keys its host handles, in words. */
    description?: string | undefined;
    /** One chips' list, shown before the entry. */
    children?: Snippet | undefined;
    /** The typed text; bindable. */
    value: string;
    /**
     * The control that holds the toolbar's tab stop, by its `data-control`;
     * bindable. The entry's own is `entry`, which holds it by default.
     */
    activeItem?: string | undefined;
    /** The suggestions, in order. */
    options?: readonly QueryInputOption[] | undefined;
    /** Whether the suggestions show, under the entry that holds the stop. */
    open?: boolean | undefined;
    /** The id of the option highlighted, which the host's keys move. */
    highlighted?: string | undefined;
    /** Called with an option's id when it is pressed. */
    onoptionselect?: ((optionId: string) => void) | undefined;
    /**
     * Called with the id of the option the pointer moves over, and with
     * undefined once it leaves the list.
     */
    onhighlightchange?: ((optionId: string | undefined) => void) | undefined;
    /** Shown in the suggestions when there are no options. */
    emptyText?: string | undefined;
    /** A hint at the foot of the suggestions. */
    footer?: string | undefined;
    /**
     * Called with the number of chips the unfocused field hides; answers
     * their words, such as "+3 more". Required with chips.
     */
    hiddenLabel?: ((count: number) => string) | undefined;
  } & NativeProps<
    "input",
    | "label"
    | "value"
    | "type"
    | "role"
    | "tabindex"
    | "autocomplete"
    | "defaultValue"
    | `aria-${"label" | "labelledby" | "expanded" | "controls" | "activedescendant" | "autocomplete"}`
  >;
