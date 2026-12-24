import type {
  QueryBarConfig,
  QuickFiltersConfig,
} from "@canonical/dataviews-core/bindings";
import type { NativeProps, Part } from "../../types.js";

/**
 * Props of the query bar; the rest reach its outer `div`.
 *
 * @experimental Pre-release: the whole surface is still settling, and this
 * name may change or move.
 */
export type DataViewsQueryBarProps = {
  /** Its name; the messages' `queryBar` by default. */
  label?: string | undefined;
  /**
   * The fields shown as quick filters beside the bar, in order; each must be in
   * the schema.
   */
  quickFilters?: QuickFiltersConfig["fields"] | undefined;
  /**
   * Named values per field, offered first and resolved when committed; each
   * field must be in the schema.
   */
  presets?: QueryBarConfig["presets"] | undefined;
} & NativeProps<"div", "label" | "role">;

/** The component, which reads everything else from the enclosing root. */
export type DataViewsQueryBarComponent = Part<DataViewsQueryBarProps>;
