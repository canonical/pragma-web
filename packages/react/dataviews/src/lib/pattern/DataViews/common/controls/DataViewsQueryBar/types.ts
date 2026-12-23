import type {
  QueryBarConfig,
  QuickFiltersConfig,
} from "@canonical/dataviews-core/bindings";
import type { ComponentProps } from "react";

/** A command an invoker button runs on the sheet's dialog. */
export type InvokerCommand = "show-modal" | "close";

/** The query bar's own props. */
type OwnProps = {
  /** The field's name; the messages' `queryBar` by default. */
  readonly label?: string;
  /**
   * The fields shown as quick filters beside the field, in order; each must
   * be in the schema. A name takes the arrangement its field suits; an
   * entry with an `arrangement` takes that one.
   */
  readonly quickFilters?: QuickFiltersConfig["fields"];
  /**
   * Named values per field name, offered first among its value options and
   * resolved when committed; each field must be in the schema.
   */
  readonly presets?: NonNullable<QueryBarConfig["presets"]>;
};

/**
 * Props of the connected query bar. The rest reach its root `div`, apart
 * from `children`, which the bar renders itself, and `role`. It reads the
 * store, its schema and its messages from the enclosing root, so it takes
 * none of them.
 *
 * @experimental Pre-release: the whole surface is still settling, and this
 * name may change or move before the first release.
 */
export type DataViewsQueryBarProps = OwnProps &
  Omit<ComponentProps<"div">, keyof OwnProps | "children" | "role">;
