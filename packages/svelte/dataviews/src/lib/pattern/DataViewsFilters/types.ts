import type { Naming, NativeProps, Part } from "../../types.js";

/**
 * Props of the filters; the rest reach the `form` around them.
 *
 * @experimental Pre-release: the whole surface is still settling, and this
 * name may change or move.
 */
export type DataViewsFiltersProps = {
  /** Its name; the messages' `filters` by default. */
  label?: string | undefined;
  /**
   * The fields shown by default, in order; all of them when left out. Naming a
   * field the collection lacks throws.
   */
  primary?: readonly string[] | undefined;
} & NativeProps<"form", Naming | "method" | "onsubmit">;

/** The component, which reads everything else from the enclosing root. */
export type DataViewsFiltersComponent = Part<DataViewsFiltersProps>;
