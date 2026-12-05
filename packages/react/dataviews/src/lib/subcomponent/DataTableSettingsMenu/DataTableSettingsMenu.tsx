import type { DataViewsMessages } from "@canonical/dataviews-core";
import {
  type ReactElement,
  type ReactNode,
  useCallback,
  useContext,
  useMemo,
} from "react";
import {
  type DropdownMenuEntry,
  type DropdownMenuItem,
  withDropdownMenu,
} from "../../common/DropdownButtonStandIn/index.js";
import { IconButtonStandIn } from "../../common/IconButtonStandIn/index.js";
import { MessagesContext } from "../../common/index.js";
import { composeMessage } from "../../utils/index.js";
import { ItemLabel } from "./common/ItemLabel/index.js";
import { SETTINGS_MENU_MARK } from "./constants.js";
import LabelsContext from "./LabelsContext.js";
import SettingsMenuContext from "./SettingsMenuContext.js";
import type {
  ColumnChange,
  ColumnSetting,
  DataTableSettingsMenuProps,
  SettingsDestinations,
  SettingsMenuFacts,
} from "./types.js";
import { spellDestinationKey } from "./utils/index.js";

const componentCssClassName = "ds data-table-settings-menu";

/** The icon button and the menu it opens. */
const MenuTrigger = withDropdownMenu(IconButtonStandIn);

/** The message naming each change to a column. */
const CHANGE_MESSAGES = {
  hide: "hideNamedColumn",
  show: "showNamedColumn",
  "move-left": "moveNamedColumnLeft",
  "move-right": "moveNamedColumnRight",
} as const satisfies Readonly<Record<ColumnChange, keyof DataViewsMessages>>;

/** The menu's items, what choosing each does and what each says, by key. */
type ListedItems = {
  readonly items: DropdownMenuEntry[];
  readonly actions: ReadonlyMap<string, () => void>;
  readonly labels: ReadonlyMap<string, ReactNode>;
};

/** What one change to one column is called, with the column's own heading. */
const describeChange = (
  setting: ColumnSetting,
  change: ColumnChange,
  messages: DataViewsMessages,
): ReactNode =>
  composeMessage((place) =>
    messages[CHANGE_MESSAGES[change]](place(setting.column.header)),
  );

/** What a column that cannot be hidden says in place of its toggle. */
const describeAlwaysShown = (
  setting: ColumnSetting,
  messages: DataViewsMessages,
): ReactNode =>
  composeMessage((place) =>
    messages.columnAlwaysShown(place(setting.column.header)),
  );

/** The changes a column is listed with, in the order they are listed. */
const listChanges = (setting: ColumnSetting): readonly ColumnChange[] => [
  setting.hidden ? "show" : "hide",
  "move-left",
  "move-right",
];

/**
 * The menu's items, with what choosing and showing each one does, by its
 * key; each carries its link where a destination is given.
 */
const listItems = (
  {
    settings,
    resettable,
    reason,
    onChange,
    onReset,
  }: Pick<
    SettingsMenuFacts,
    "settings" | "resettable" | "reason" | "onChange" | "onReset"
  >,
  messages: DataViewsMessages,
  destinations: SettingsDestinations | null,
): ListedItems => {
  const actions = new Map<string, () => void>([["reset", onReset]]);
  const labels = new Map<string, ReactNode>();
  /** An item rendered by the shared label, its content kept by key. */
  const buildItem = (
    key: string,
    content: ReactNode,
    disabled: boolean,
    url: string | undefined,
  ): DropdownMenuItem => {
    labels.set(key, content);
    const item = { key, disabled, displayItemsType: "custom" as const };
    // A disabled item leads nowhere, so before scripts it is hidden too.
    return disabled || url === undefined
      ? { ...item, Component: ItemLabel }
      : { ...item, url, Component: ItemLabel };
  };
  // Waiting, every item is disabled, and the reason stands first.
  const waiting = reason !== null;
  const items: DropdownMenuEntry[] = waiting
    ? [
        buildItem("reason", reason, true, undefined),
        { type: "separator", key: "separator:reason" },
      ]
    : [];
  const changes = settings.flatMap((setting): DropdownMenuEntry[] => {
    const { id, hideable } = setting.column;
    const entries = listChanges(setting).map((change) => {
      const key = spellDestinationKey(id, change);
      const url = destinations?.changes.get(key);
      actions.set(key, () => {
        onChange(id, change);
      });
      // A column that cannot be hidden says so where its toggle would be,
      // and choosing it says so again, so a reader who cannot see a greyed
      // item still hears why.
      return hideable === false && change === "hide"
        ? buildItem(key, describeAlwaysShown(setting, messages), waiting, url)
        : buildItem(
            key,
            describeChange(setting, change, messages),
            waiting || !setting.offers[change],
            url,
          );
    });
    return [...entries, { type: "separator", key: `separator:${id}` }];
  });
  items.push(
    ...changes,
    buildItem(
      "reset",
      messages.resetTableSettings,
      waiting || !resettable,
      destinations?.reset,
    ),
  );
  return { items, actions, labels };
};

/**
 * Almost all configurable aspects of the table are available through the table
 * settings menu. This menu provides a centralized interface accessed through a
 * settings wheel (gear) icon button in the table header for column reordering,
 * column pinning, column visibility, and resetting user customizations. It also
 * links to a keyboard shortcuts reference modal.
 *
 * Given to a table with an `id` as its `settings`; covers visibility, place and
 * the reset, with no pinning.
 *
 * `import { DataTableSettingsMenu } from "@canonical/dataviews-react";`
 *
 * @implements ds:apps.subcomponent.data_table-settings_menu
 *
 * @experimental Pre-release: the whole surface is still settling, and this
 * name may change or move before the first release.
 */
export default function DataTableSettingsMenu({
  className,
  ...rest
}: DataTableSettingsMenuProps): ReactElement {
  const menu = useContext(SettingsMenuContext);
  if (menu === null) {
    throw new Error(
      "DataTableSettingsMenu must be given to a DataTable as its settings",
    );
  }
  const {
    settings,
    resettable,
    reason,
    hydrated,
    onChange,
    onReset,
    listDestinations,
  } = menu;
  const messages = useContext(MessagesContext);
  // Read only before scripts run: after, every item acts in place.
  const destinations = hydrated ? null : listDestinations();
  const { items, actions, labels } = useMemo(
    () =>
      listItems(
        { settings, resettable, reason, onChange, onReset },
        messages,
        destinations,
      ),
    [settings, resettable, reason, onChange, onReset, messages, destinations],
  );
  const choose = useCallback(
    (item: DropdownMenuItem) => {
      // Every item listed here has a key; separators are not chosen.
      actions.get(String(item.key))?.();
    },
    [actions],
  );
  // No location before scripts run: no link leads anywhere, so the button
  // is drawn disabled, keeping its name and its place.
  const disabled = !hydrated && destinations === null;
  return (
    <LabelsContext value={labels}>
      <MenuTrigger
        {...rest}
        icon="settings"
        importance="tertiary"
        className={[componentCssClassName, className].filter(Boolean).join(" ")}
        aria-label={messages.tableSettings}
        disabled={disabled}
        items={items}
        onSelect={choose}
      />
    </LabelsContext>
  );
}

// The table knows the menu among its settings by this mark, never by
// importing it, so a table that places no menu ships none.
Object.defineProperty(DataTableSettingsMenu, SETTINGS_MENU_MARK, {
  value: true,
});
