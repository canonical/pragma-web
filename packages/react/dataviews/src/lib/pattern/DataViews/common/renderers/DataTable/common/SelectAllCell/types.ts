import type { Selection } from "@canonical/dataviews-core";
import type { ComponentProps } from "react";

type OwnProps = {
  /** The collection's selection, which the checkbox adds to and removes from. */
  readonly selection: Selection;
  /**
   * The drawn row identities the model still holds: the scope this control
   * acts on.
   */
  readonly ids: readonly string[];
  /**
   * Attaches this cell to the table's geometry. The stylesheet sizes the
   * selection track, and the columns share whatever width it leaves.
   */
  readonly reserve: (cell: HTMLTableCellElement) => () => void;
};

/**
 * Props of the select-all header cell: its own, and the native props of the
 * `div` it renders as its root. The cell owns its role, and its ref is the
 * table's geometry, so neither is taken.
 */
export type SelectAllCellProps = OwnProps &
  Omit<ComponentProps<"th">, keyof OwnProps | "children" | "role" | "ref">;
