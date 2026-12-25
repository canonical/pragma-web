import type { Naming, NativeProps, Part } from "../../types.js";

/**
 * Props of the saved views; the rest reach their `fieldset`.
 *
 * @experimental Pre-release: the whole surface is still settling, and this
 * name may change or move.
 */
export type DataViewsSavedViewsProps = {
  /** The group's accessible name; the messages' `savedViews` by default. */
  label?: string | undefined;
} & NativeProps<"fieldset", Naming | "role" | "aria-busy">;

/** The component, which reads everything else from the enclosing root. */
export type DataViewsSavedViewsComponent = Part<DataViewsSavedViewsProps>;
