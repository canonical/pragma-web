import type { DataViewsMessages } from "@canonical/dataviews-core";
import type { Snippet } from "svelte";
import type { NativeProps } from "../../types.js";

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
  /** What the renderer draws: a table, cards or anything else. */
  readonly content: Snippet;
};

type OwnProps = {
  /**
   * The switch's accessible name, which names its choice too; the messages'
   * `renderer` by default.
   */
  label?: string | undefined;
  /** The renderers offered, in order; the first shows until another is chosen. */
  renderers: readonly RendererChoice[];
  /**
   * Any of the messages, over the English record. Left out inside a root, the
   * switch speaks the root's words.
   */
  messages?: Partial<DataViewsMessages> | undefined;
};

/**
 * Props of the renderer switch. Every other attribute goes to its `section`,
 * which `label` names.
 *
 * @experimental A prototype that no entry of the package exports: its shape
 * may change, or it may be withdrawn.
 */
export type RendererSwitchProps = OwnProps &
  NativeProps<"section", keyof OwnProps | "aria-label" | "aria-labelledby">;
