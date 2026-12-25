import type { Naming, NativeProps, Part } from "../../types.js";

/**
 * Props of the sort panel; the rest reach its `section`.
 *
 * @experimental Pre-release: the whole surface is still settling, and this
 * name may change or move.
 */
export type DataViewsSortPanelProps = {
  /** The panel's accessible name; the messages' `sortPanel` by default. */
  label?: string | undefined;
} & NativeProps<"section", Naming | "tabindex">;

/** The component, which reads everything else from the enclosing root. */
export type DataViewsSortPanelComponent = Part<DataViewsSortPanelProps>;
