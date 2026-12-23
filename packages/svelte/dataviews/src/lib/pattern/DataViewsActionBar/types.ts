import type { Snippet } from "svelte";
import type { Naming, NativeProps, Part } from "../../types.js";

/**
 * Props of the action bar; the rest reach its `fieldset`.
 *
 * @experimental Pre-release: the whole surface is still settling, and this
 * name may change or move.
 */
export type DataViewsActionBarProps = {
  /** Its name; the messages' `actionBar` by default. */
  label?: string | undefined;
  /** The count of selected rows by default; null shows none. */
  indicator?: Snippet | null | undefined;
  /** The actions, each reading the selection as it is activated. */
  children?: Snippet | undefined;
} & NativeProps<"fieldset", Naming | "role">;

/** The component, which reads everything else from the enclosing root. */
export type DataViewsActionBarComponent = Part<DataViewsActionBarProps>;
