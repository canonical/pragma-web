import type { IconName } from "@canonical/ds-assets";
import type { ModifierFamily } from "@canonical/ds-types";
import type { Snippet } from "svelte";
import type { SvelteHTMLElements } from "svelte/elements";

type OwnProps = {
  /** The metadata or status the tag represents. */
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
 * Tag props. A tag is read-only, so it renders a `<span>` and extends native
 * `<span>` props. Its text comes from `value` and `lead`, so it takes no
 * children.
 */
export type TagProps = OwnProps &
  Omit<SvelteHTMLElements["span"], keyof OwnProps | "children">;
