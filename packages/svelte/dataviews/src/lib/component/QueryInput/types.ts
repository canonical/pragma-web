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
      /**
       * Called with the clear control's click. Passing it, or `clearHref`,
       * shows the control. With `clearHref`, `preventDefault()` keeps the link
       * from navigating.
       */
      onclear: PressHandler;
      /**
       * Makes the clear control a link to this address, so that clearing
       * works before scripts run; a click still calls `onclear`, when given.
       */
      clearHref?: string | undefined;
      /** The clear control's accessible name, such as "Clear filters and search". */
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
      /** Shows the spinner in the suggestions. */
      loading: true;
      /** The words announced while the suggestions load, such as "Loading suggestions". */
      loadingLabel: string;
    };

/**
 * Props of the query input: `id`, `class` and `style` reach its root, and the
 * rest reach its own entry, an `input`. Chips need `hiddenLabel`, the words
 * for the ones an unfocused field hides.
 */
export type QueryInputProps = ClearProps &
  LoadingProps & {
    /** The accessible name of the entry and of the toolbar. */
    label: string;
    /** The toolbar's accessible description: the keys its host handles. */
    description?: string | undefined;
    /** One `QueryChips` group, shown before the entry. */
    children?: Snippet | undefined;
    /** The typed text; bindable. */
    value: string;
    /** Shown while nothing is typed and no chip is held. */
    placeholder?: NativeProps<"input">["placeholder"];
    /**
     * Disables the field, its clear control included; the suggestions stay
     * closed.
     */
    disabled?: NativeProps<"input">["disabled"];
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
     * their words, such as "+3 more", from the host's messages. Required with
     * chips.
     */
    hiddenLabel?: ((count: number) => string) | undefined;
  } & NativeProps<
    "input",
    | "label"
    | "value"
    | "placeholder"
    | "disabled"
    | "type"
    | "role"
    | "tabindex"
    | "autocomplete"
    | "defaultValue"
    | `aria-${"label" | "labelledby" | "expanded" | "controls" | "activedescendant" | "autocomplete"}`
  >;
