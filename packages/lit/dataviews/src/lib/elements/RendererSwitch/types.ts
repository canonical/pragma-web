import type { DataViewsMessages } from "@canonical/dataviews-core";
import type { Renderable } from "../../types.js";

/**
 * One renderer a switch offers: its identity, the name the choice shows, and
 * what it draws once chosen.
 *
 * @experimental A prototype that no entry of the package exports: its shape
 * may change, or it may be withdrawn.
 */
export type RendererChoice = {
  /** The renderer's identity, unique within the switch. */
  readonly id: string;
  /** The renderer's name, on the button that chooses it and naming its region. */
  readonly label: string;
  /**
   * What the renderer draws, in the switch's shadow root: a table, cards or
   * any other element, which brings its own stylesheets there.
   */
  readonly content: Renderable;
};

/**
 * Properties of the renderer switch.
 *
 * No template checks a property, so the switch checks when it draws, and
 * throws with no renderer, and with two renderers of one id.
 *
 * @experimental A prototype that no entry of the package exports: its shape
 * may change, or it may be withdrawn.
 */
export type RendererSwitchProps = {
  /**
   * The switch's accessible name, and its choice's; the messages' `renderer`
   * when left out. Attribute `label`.
   */
  label?: string | undefined;
  /**
   * The renderers offered, in order; the first shows until another is chosen.
   * Undefined until the page has them: the switch waits, and leaves a server's
   * markup as it is. Property only.
   */
  renderers: readonly RendererChoice[] | undefined;
  /**
   * Any of the messages, over the English record: with them the switch speaks
   * for itself, and needs no root around it. Left out, it speaks the words of
   * the enclosing root, and waits outside one. Property only.
   */
  messages?: Partial<DataViewsMessages> | undefined;
};
