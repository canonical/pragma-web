import type { Naming, NativeProps, Part } from "../../types.js";

/**
 * Props of the search. The rest reach the `input`, not the form around it;
 * its value is the query's, so none is taken.
 *
 * @experimental Pre-release: the whole surface is still settling, and this
 * name may change or move.
 */
export type DataViewsSearchProps = {
  /**
   * The input's visible label, which names the search; the messages' `search`
   * by default.
   */
  label?: string | undefined;
} & NativeProps<
  "input",
  Naming | "type" | "name" | "value" | "defaultValue" | "oninput" | "form"
>;

/** The component, which reads everything else from the enclosing root. */
export type DataViewsSearchComponent = Part<DataViewsSearchProps>;
