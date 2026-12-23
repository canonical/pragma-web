import type {
  PredicateOperand,
  PredicateOperator,
} from "@canonical/dataviews-core";
import type { ComponentProps } from "react";
import type { QuickFilterArrangement } from "./common/QuickFilter/index.js";

/**
 * A named value of one field, such as "Last 7 days", offered first among
 * its value options. `resolve` is called when it is committed, and the
 * clause it returns becomes the chip: a relative date resolves to the
 * dates it names at that moment.
 *
 * @experimental Pre-release: the whole surface is still settling, and this
 * name may change or move before the first release.
 */
export type DataViewsQueryBarPreset = {
  /** What the preset is called among the suggestions. */
  readonly label: string;
  /** The clause's operator and operands, as they stand when committed. */
  readonly resolve: () => {
    readonly operator: PredicateOperator;
    readonly operands: readonly PredicateOperand[];
  };
};

/** A command an invoker button runs on the sheet's dialog. */
export type InvokerCommand = "show-modal" | "close";

/**
 * How a quick filter shows its field: its values as words beside its name,
 * or a filter button opening a panel of controls.
 *
 * @experimental Pre-release: the whole surface is still settling, and this
 * name may change or move before the first release.
 */
export type DataViewsQueryBarQuickFilterArrangement = QuickFilterArrangement;

/**
 * A quick filter with its arrangement asked for: its values as words
 * beside its name, or a filter button opening a panel. Without one, a
 * choice of one value among two to five declared shows as words, and any
 * other field as a filter button.
 *
 * @experimental Pre-release: the whole surface is still settling, and this
 * name may change or move before the first release.
 */
export type DataViewsQueryBarQuickFilter = {
  /** The field, which the schema declares. */
  readonly field: string;
  /** How it shows; words need a choice with declared values. */
  readonly arrangement: DataViewsQueryBarQuickFilterArrangement;
};

/** The query bar's own props. */
type OwnProps = {
  /** The field's name; the messages' `queryBar` by default. */
  readonly label?: string;
  /**
   * The fields shown as quick filters beside the field, in order; each must
   * be in the schema. A name takes the arrangement its field suits; an
   * entry with an `arrangement` takes that one.
   */
  readonly quickFilters?: readonly (string | DataViewsQueryBarQuickFilter)[];
  /**
   * Named values per field name, offered first among its value options and
   * resolved when committed; each field must be in the schema.
   */
  readonly presets?: {
    readonly [field: string]: readonly DataViewsQueryBarPreset[];
  };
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
