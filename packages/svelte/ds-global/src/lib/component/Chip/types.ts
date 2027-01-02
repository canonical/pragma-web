import type { IconName } from "@canonical/ds-assets";
import type { ModifierFamily } from "@canonical/ds-types";
import type { Snippet } from "svelte";
import type { SvelteHTMLElements } from "svelte/elements";

/**
 * The Chip's design-system props, shared by both of its possible roots.
 * Private: `ChipProps` below is the public type, so the name a consumer
 * imports is the one that describes what `<Chip>` accepts.
 */
type OwnProps = {
  /** The attribute or entity the chip represents. */
  value: string;

  /** Optional key shown before the value, followed by a colon. */
  lead?: string;

  /** Name of the design-system icon shown before the lead and value. */
  icon?: IconName;

  /** Badge shown after the value. Use the `Badge` component. */
  badge?: Snippet;

  /**
   * Severity modifier, for a condition.
   * - "information": Informative
   * - "warning": Cautionary
   * - "error": Negative
   */
  severity?: ModifierFamily<"severity">;

  /**
   * Release stage modifier.
   * - "experimental": Early exploration
   * - "alpha": Functionally incomplete
   * - "beta": Feature-complete, not hardened
   * - "stable": Production-ready
   */
  release?: ModifierFamily<"release">;
};

/**
 * Native props forwarded to the chip's dismiss control. `onclick` belongs to
 * `ondismiss`, and the control has no children of its own.
 */
export type ChipDismissProps = Omit<
  SvelteHTMLElements["button"],
  "onclick" | "children"
>;

/**
 * Action chip — the whole chip is the action. Rendered as a `<button>`, so it
 * extends native `<button>` props.
 */
type ActionChipProps = OwnProps & {
  /** Called when the chip is activated. Its presence makes the chip a button. */
  onclick: NonNullable<SvelteHTMLElements["button"]["onclick"]>;

  /** An action chip has no dismiss control. */
  ondismiss?: never;

  /** An action chip has no dismiss control to pass props to. */
  dismissProps?: never;
} & Omit<
    SvelteHTMLElements["button"],
    keyof OwnProps | "onclick" | "ondismiss" | "dismissProps" | "children"
  >;

/**
 * Dismissible chip — only its dismiss control is an action. Rendered as a
 * `<span>`, so it extends native `<span>` props.
 */
type DismissibleChipProps = OwnProps & {
  /** A dismissible chip is not itself clickable. */
  onclick?: never;

  /**
   * Called when the chip's dismiss control is activated. Its presence makes
   * the chip dismissible, and the control its one action.
   */
  ondismiss: () => void;

  /**
   * Native props forwarded to the dismiss control, for example
   * `{ disabled: true }` while the removal is saving, or a custom
   * `aria-label` when the chip's text is not context enough.
   */
  dismissProps?: ChipDismissProps;
} & Omit<
    SvelteHTMLElements["span"],
    keyof OwnProps | "onclick" | "ondismiss" | "dismissProps" | "children"
  >;

/**
 * Chip props: a discriminated union on the chip's one action. A chip with an
 * `onclick` renders a `<button>` and extends button props; a chip with an
 * `ondismiss` renders a `<span>` whose dismiss control is the only action. A
 * chip always has exactly one of the two — use a tag for read-only metadata.
 */
export type ChipProps = ActionChipProps | DismissibleChipProps;
