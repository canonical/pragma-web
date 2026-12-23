import type { DataViewsMessages } from "../messages/index.js";
import type {
  ArrangedSetting,
  ColumnBase,
  ColumnChange,
  ColumnHeading,
  MenuItem,
  SortChange,
} from "./types.js";

/** What one heading's menu is read from. */
type HeadingMenuConfig = Pick<
  ArrangedSetting<ColumnBase>,
  "changes" | "hideable"
> &
  Pick<ColumnHeading, "field" | "sortable"> & {
    /** The column's id. */
    readonly id: string;
    /** Whether the reader's own ordering names the field. */
    readonly isStated: boolean;
    /** Whether no column can change yet. */
    readonly isWaiting: boolean;
    readonly messages: DataViewsMessages;
  };

/**
 * A heading's menu: its sort where it offers one, with its removal where the
 * reader's ordering names it, then whether the column shows and its place. A
 * column that may not be hidden is offered no hiding. Null where nothing
 * would do anything, were no change waiting.
 */
export default function listHeadingMenu({
  id,
  field,
  sortable,
  isStated,
  hideable,
  changes,
  isWaiting,
  messages,
}: HeadingMenuConfig): ColumnHeading["menu"] {
  if (
    !sortable &&
    !changes.hide &&
    !changes["move-left"] &&
    !changes["move-right"]
  ) {
    return null;
  }
  const place = (
    direction: "asc" | "desc",
    label: string,
  ): MenuItem<SortChange> => ({
    id: direction,
    label,
    disabled: false,
    change: { kind: "place", column: id, field, direction },
  });
  const arrange = (
    change: ColumnChange,
    label: string,
  ): MenuItem<ColumnChange> => ({
    id: change,
    label,
    disabled: isWaiting || !changes[change],
    change,
  });
  const removal: MenuItem<SortChange> = {
    id: "remove",
    label: messages.removeFromSort,
    disabled: false,
    change: { kind: "remove", column: id, field },
  };
  return {
    sort: sortable
      ? [
          place("asc", messages.sortAscending),
          place("desc", messages.sortDescending),
          ...(isStated ? [removal] : []),
        ]
      : [],
    column: [
      ...(hideable ? [arrange("hide", messages.hideColumn)] : []),
      arrange("move-left", messages.moveColumnLeft),
      arrange("move-right", messages.moveColumnRight),
    ],
  };
}
