/** The header cell's contract: its props. */

import type {
  ColumnChange,
  ColumnHeading,
  GridInteraction,
  SizingBounds,
  SortChange,
  SortPlace,
} from "@canonical/dataviews-core/bindings";
import type { ComponentProps, ReactNode } from "react";
import type { HeadedDataTableColumn } from "../types.js";

type OwnProps = {
  /** The column, whether it sorts and resizes, and its menu, from the core. */
  readonly heading: ColumnHeading<HeadedDataTableColumn>;
  /**
   * Where this column's field stands in the ordering in force — the query's
   * own terms, or the source's default when it states none — or null when
   * the ordering does not name it. Shown whether or not the column offers
   * sorting: a column the rows are ordered by says so.
   */
  readonly precedence: SortPlace | null;
  /**
   * Whether this header carries `aria-sort`: the column of the ordering's
   * first term, and only the first column showing that field. Every other
   * header omits it, so exactly one claims the sort.
   */
  readonly primary: boolean;
  /**
   * The destination a plain activation leads to without scripting — the
   * next ordering, from the first page, as `?query` — or null where the
   * provider has no location to lead to.
   */
  readonly destination: string | null;
  /**
   * Whether scripts have taken over. Before then a sortable header is its
   * link, or a plain label without a destination; after, a button.
   */
  readonly hydrated: boolean;
  /**
   * Why the last activation of this header changed nothing, worded, or null:
   * shown beside the control while it stands, and said by the table's
   * announcer when it happened.
   */
  readonly reason: string | null;
  /**
   * Change the ordering, from the heading or its menu. This,
   * `onChangeColumn` and `onClearRefusal` are the table's, one identity for
   * every column, so a render of the header row renders no column's menu
   * again.
   */
  readonly onSort: (change: SortChange) => void;
  /** Why no column can change yet, or null; its menu says it first. */
  readonly columnsReason: string | null;
  /** Hide or move a column, from its menu; one identity for every column. */
  readonly onChangeColumn: (columnId: string, change: ColumnChange) => void;
  /** Let a refusal's reason go, once focus leaves the header and its menu. */
  readonly onClearRefusal: () => void;
  /** The table's grid interaction, which every resize path commands. */
  readonly interaction: GridInteraction;
  /**
   * The widths a resize may leave this column at, from the declared sizing
   * the table's widths are solved from.
   */
  readonly bounds: SizingBounds;
  /** The column's resolved width, for a resize capture. */
  readonly width: number;
  /** The id this header's label carries, for the resize handle's name. */
  readonly labelId: string;
  /**
   * Say something through the table's announcer: the resize handle's hint
   * as a press starts placing the column's edge.
   */
  readonly announce: (message: ReactNode) => void;
};

/**
 * Props of one header cell: its own, and the native props of the `th` it
 * renders as its root. The cell owns its role, its name, its sort state,
 * its description, its blur and its ref, which places its reason, all
 * derived from the column and the ordering in force, so those are not taken.
 */
export type HeaderCellProps = OwnProps &
  Omit<
    ComponentProps<"th">,
    | keyof OwnProps
    | "children"
    | "role"
    | "aria-labelledby"
    | "aria-sort"
    | "aria-describedby"
    | "onBlur"
    | "ref"
  >;
