import type { DataViewsMessages } from "../messages/index.js";
import type { ColumnChange, ColumnOffer, SettingItem } from "./types.js";

/** What one column's items are read from. */
type SettingItemsConfig = ColumnOffer & {
  readonly hidden: boolean;
  /** The column's id. */
  readonly id: string;
  /** Whether no column can change yet. */
  readonly isWaiting: boolean;
  readonly messages: DataViewsMessages;
};

/**
 * What the settings menu lists for one column. One that may not be hidden
 * says so where its hiding would be, and can be chosen, so that a reader who
 * cannot see a greyed item still hears why.
 */
export default function listSettingItems({
  id,
  hidden,
  hideable,
  changes,
  isWaiting,
  messages,
}: SettingItemsConfig): readonly SettingItem[] {
  const build = (
    change: ColumnChange,
    write: SettingItem["write"],
  ): SettingItem => ({
    id: `${change}:${id}`,
    kind: "change",
    write,
    disabled: isWaiting || !changes[change],
    change,
  });
  const hiding: SettingItem = hideable
    ? build("hide", messages.hideNamedColumn)
    : {
        ...build("hide", messages.columnAlwaysShown),
        kind: "always-shown",
        disabled: isWaiting,
      };
  return [
    hidden ? build("show", messages.showNamedColumn) : hiding,
    build("move-left", messages.moveNamedColumnLeft),
    build("move-right", messages.moveNamedColumnRight),
  ];
}
