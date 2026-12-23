import {
  memo,
  type ReactElement,
  useCallback,
  useContext,
  useId,
  useMemo,
} from "react";
import {
  type DropdownMenuEntry,
  type DropdownMenuItem,
  withDropdownMenu,
} from "../../../../../../../common/DropdownButtonStandIn/index.js";
import { IconButtonStandIn } from "../../../../../../../common/IconButtonStandIn/index.js";
import { MessagesContext } from "../../../../../../../common/index.js";
import { composeMessage } from "../../../../../../../utils/index.js";
import type { HeaderMenuProps } from "./types.js";

const componentCssClassName = "ds data-table-header-menu";

/** The icon button and the menu it opens. */
const MenuTrigger = withDropdownMenu(IconButtonStandIn);

/**
 * The menu's entries: why nothing about the column can change yet, then the
 * core's items, its sort apart from the rest.
 */
const listEntries = (
  { sort, column }: HeaderMenuProps["menu"],
  columnsReason: string | null,
): DropdownMenuEntry[] => {
  const reason: DropdownMenuEntry[] =
    columnsReason === null
      ? []
      : [
          { key: "reason", label: columnsReason, disabled: true },
          { type: "separator", key: "separator:reason" },
        ];
  const separator: DropdownMenuEntry[] =
    sort.length === 0 ? [] : [{ type: "separator", key: "separator" }];
  const build = ({
    id,
    label,
    disabled,
  }: (typeof sort | typeof column)[number]): DropdownMenuEntry => ({
    key: id,
    label,
    disabled,
  });
  return [...reason, ...sort.map(build), ...separator, ...column.map(build)];
};

/**
 * One column's header menu: its sort, visibility and place, from an icon
 * button named for the column.
 *
 * Offered once scripts run; choosing an item closes the menu and returns
 * focus to its button.
 *
 * @implements ds:apps.subcomponent.data_table-header_menu
 */
const HeaderMenu = ({
  columnId,
  header,
  menu,
  columnsReason,
  onSort,
  onChangeColumn,
}: HeaderMenuProps): ReactElement => {
  const messages = useContext(MessagesContext);
  const labelId = useId();
  const items = useMemo(
    () => listEntries(menu, columnsReason),
    [menu, columnsReason],
  );
  // One identity while the menu holds, so the menu's own context holds.
  const choose = useCallback(
    ({ key }: DropdownMenuItem) => {
      const sort = menu.sort.find(({ id }) => id === key);
      if (sort !== undefined) onSort(sort.change);
      const column = menu.column.find(({ id }) => id === key);
      if (column !== undefined) onChangeColumn(columnId, column.change);
    },
    [columnId, menu, onSort, onChangeColumn],
  );
  // A menu's name does not follow the button's reference, so a text heading
  // names the menu itself, and any other is referenced again.
  const name =
    typeof header === "string"
      ? { label: messages.columnOptions(header) }
      : { labelledBy: labelId };
  return (
    <>
      {/* The column's heading need not be text, so it names the button by
          reference. */}
      <span id={labelId} hidden>
        {composeMessage((place) => messages.columnOptions(place(header)))}
      </span>
      <MenuTrigger
        icon="menu-contextual"
        importance="tertiary"
        className={componentCssClassName}
        aria-labelledby={labelId}
        items={items}
        onSelect={choose}
        {...name}
      />
    </>
  );
};

export default memo(HeaderMenu);
