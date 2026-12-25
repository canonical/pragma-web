import type { Snippet } from "svelte";
import type { Naming, NativeProps, Part } from "../../types.js";

/**
 * Props of the action bar; the rest reach its `fieldset`.
 *
 * @experimental Pre-release: the whole surface is still settling, and this
 * name may change or move.
 */
export type DataViewsActionBarProps = {
  /** The group's accessible name; the messages' `actionBar` by default. */
  label?: string | undefined;
  /**
   * The selection indicator: the count of selected rows by default. A snippet
   * of your own, such as a menu that opens the selection, replaces it; `null`
   * shows none.
   */
  indicator?: Snippet | null | undefined;
  /**
   * The actions that apply to the selection. Each reads the selection when it
   * is activated, through `getDataViews`, so the bar takes no second copy of
   * it.
   */
  children?: Snippet | undefined;
} & NativeProps<"fieldset", Naming | "role">;

/** The component, which reads everything else from the enclosing root. */
export type DataViewsActionBarComponent = Part<DataViewsActionBarProps>;
