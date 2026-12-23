import type {
  ColumnChange,
  ColumnHeading,
  SortChange,
} from "@canonical/dataviews-core/bindings";
import type { ReactNode } from "react";

/**
 * Props of one column header's menu.
 *
 * Exempt from the native-prop extension convention: an internal renderer
 * with no single native root (a label, a trigger and its menu as
 * siblings), forwarding no caller's native props.
 */
export type HeaderMenuProps = {
  /** The column the menu acts on, handed back with each choice. */
  readonly columnId: string;
  /** The column's heading, which names the menu's trigger. */
  readonly header: ReactNode;
  /**
   * The items, as the core lists them: one object while they say the same,
   * so a render of the header row renders no menu again.
   */
  readonly menu: NonNullable<ColumnHeading["menu"]>;
  /** Why no column can change yet, shown first. */
  readonly columnsReason: string | null;
  /** Change the ordering; one identity for every column. */
  readonly onSort: (change: SortChange) => void;
  /** Hide or move a column; one identity for every column. */
  readonly onChangeColumn: (columnId: string, change: ColumnChange) => void;
};
