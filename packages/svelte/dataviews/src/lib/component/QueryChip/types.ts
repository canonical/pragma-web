import type { Snippet } from "svelte";
import type { MouseEventHandler } from "svelte/elements";
import type { Condition } from "../../common/ConditionMark/index.js";
import type { NativeProps } from "../../types.js";

/** A press on a control that is a link before scripts run, and a button after. */
type PressHandler = MouseEventHandler<HTMLAnchorElement | HTMLButtonElement>;

/** The remove control: absent, or named, and a button, a link or both. */
type RemoveProps =
  | { onremove?: undefined; removeHref?: undefined; removeLabel?: undefined }
  | {
      /**
       * Called by the remove control's click. Passing it, or `removeHref`,
       * shows the control.
       */
      onremove: PressHandler;
      /**
       * Makes the remove control a link to this address, so that removal
       * works before scripts run; a click still calls `onremove`, when given.
       */
      removeHref?: string | undefined;
      /** The remove control's accessible name, such as "Remove status is deployed". */
      removeLabel: string;
    }
  | {
      onremove?: PressHandler | undefined;
      removeHref: string;
      removeLabel: string;
    };

/** Props of a query chip; the rest reach its outer `span`. */
export type QueryChipProps = RemoveProps & {
  /** The chip's segments and at most one entry, in order. */
  children: Snippet;
  /**
   * The chip's id, which prefixes its entry's and its remove control's
   * `data-control`; the host gives each segment its own. Required inside a
   * roving toolbar.
   */
  id?: string | undefined;
  /** The whole clause, spoken as the name of the chip's parts. */
  label?: string | undefined;
  /**
   * How serious the clause's state is. Only `error` carries behaviour: the
   * clause is refused, and the first segment shows the error's glyph and gives
   * the reason in its `description`.
   */
  severity?: "information" | "warning" | "error" | undefined;
  /**
   * How the parts hold together: `separated`, the default, makes each segment
   * its own target, and `joined` makes the chip one target.
   */
  unity?: "separated" | "joined" | undefined;
  /** Disables the chip's parts and its remove control. */
  disabled?: boolean | undefined;
} & NativeProps<"span", "id" | "label" | "aria-label">;

/** A part at fault always says why. */
type FaultProps =
  | { invalid?: false | undefined; description?: string | undefined }
  | {
      /** Marks the part at fault. */
      invalid: true;
      /**
       * The part's accessible description: why it is at fault, and on a refused
       * chip, the reason.
       */
      description: string;
    };

/** What every segment takes. */
type SegmentOwnProps = FaultProps & {
  /** The part's text, such as `status` or `≥`. */
  children: Snippet;
  /** Spoken in place of the text, such as "at least" for `≥`. */
  label?: string | undefined;
  /** The operator's condition; set on the operator's segment only. */
  condition?: Condition | undefined;
};

/**
 * Props of a chip's segment. With `onactivate` it is a button once scripts
 * run, and takes a button's attributes; without, it is plain text and takes
 * a span's.
 */
export type QueryChipSegmentProps =
  | (SegmentOwnProps & {
      /** Called when the segment is activated; it makes the segment a button. */
      onactivate: () => void;
    } & NativeProps<
        "button",
        "label" | "onclick" | "type" | "disabled" | "aria-label" | "tabindex"
      >)
  | (SegmentOwnProps & { onactivate?: undefined } & NativeProps<
        "span",
        "label" | "aria-label"
      >);

/** A format template always comes with its spoken form. */
type FormatProps =
  | { template?: undefined; formatDescription?: string | undefined }
  | {
      /** A format template shown behind the typed text. */
      template: string;
      /** The format in words, such as "Date, format YYYY-MM-DD". */
      formatDescription: string;
    };

/** The typed text's fault, spoken only while it is invalid. */
type EntryFaultProps =
  | { invalid?: false | undefined; description?: undefined }
  | {
      /** Marks the typed text at fault. */
      invalid: true;
      /** Why the typed text is at fault. */
      description: string;
    };

/** Props of a chip's entry; the rest reach its `input`. */
export type QueryChipEntryProps = FormatProps &
  EntryFaultProps & {
    /** The typed text; bindable. */
    value: string;
    /** The input's accessible name, such as "Value for status". */
    label: string;
    /** Text after the typed text, such as a unit. */
    suffix?: string | undefined;
  } & NativeProps<
    "input",
    | "value"
    | "label"
    | "type"
    | "disabled"
    | "aria-invalid"
    | "aria-label"
    | "tabindex"
    | "defaultValue"
  >;
