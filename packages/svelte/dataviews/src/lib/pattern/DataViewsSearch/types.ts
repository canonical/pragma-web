import type { Naming, NativeProps } from "../../types.js";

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
