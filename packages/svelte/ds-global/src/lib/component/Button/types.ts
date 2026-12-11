import type { ModifierFamily } from "@canonical/ds-types";
import type { Snippet } from "svelte";
import type { SvelteHTMLElements } from "svelte/elements";

type BaseProps = SvelteHTMLElements["button"];

export interface ButtonProps extends BaseProps {
  /**
   * Button contents (label text).
   * The button's accessible name derives from its rendered text content,
   * so no `aria-label` is set automatically. Pass an explicit `aria-label`
   * (or `aria-labelledby`) for icon-only buttons without visible text.
   */
  children?: Snippet;
  /**
   * Visual hierarchy of the button.
   * @default "primary"
   */
  importance?: ModifierFamily<"importance">;
  /** Expected outcome of the action. */
  anticipation?: ModifierFamily<"anticipation">;
  /**
   * Brand emphasis. Every importance level has a brand version; use it for
   * actions and calls to action in an editorial setting, such as the sites
   * or documentation tiers.
   */
  emphasis?: Extract<ModifierFamily<"emphasis">, "branded">;
  /**
   * Makes the button denser for use nested inside another component, such as
   * a table cell. Outside nested contexts, use the default size.
   * @default false
   */
  nested?: boolean;
  /**
   * Leading icon slot. Renders before the label inside a `.icon` span.
   * Icon-only buttons need an explicit `aria-label` or `aria-labelledby`
   * to be accessible, and should be paired with a Tooltip that states the
   * action.
   */
  icon?: Snippet;
  /**
   * Whether the button is in a loading (busy) state. Overlays a spinner,
   * marks the button `aria-disabled`, and blocks activation
   * (clicks and form submission) so the action cannot be triggered again
   * while it is in flight. The button stays focusable, so keyboard focus is
   * not lost when loading starts.
   *
   * Passing `loading` (even as `false`) also renders a visually hidden
   * `role="status"` region after the button that announces `loadingLabel`
   * while loading. Pass it from the first render so the region exists before
   * it is needed.
   */
  loading?: boolean;
  /**
   * Text announced by assistive technology when `loading` becomes true.
   * @default "Loading"
   */
  loadingLabel?: string;
}
