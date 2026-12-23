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
import LabelsContext from "./LabelsContext.js";
import SettingsMenuContext from "./SettingsMenuContext.js";
import type { DataTableSettingsMenuProps, SettingsMenuFacts } from "./types.js";
import "@canonical/styles-dataviews/subcomponent/DataTableSettingsMenu/styles.css";

const componentCssClassName = "ds data-table-settings-menu";

/** The icon button and the menu it opens. */
const MenuTrigger = withDropdownMenu(IconButtonStandIn);

/** The menu's items, what choosing each does and what each says, by key. */
type ListedItems = {
  readonly items: DropdownMenuEntry[];
  readonly actions: ReadonlyMap<string, () => void>;
  readonly labels: ReadonlyMap<string, ReactNode>;
};

/**
 * The menu's items, with what choosing and showing each one does, by its
 * key; each carries its link where `spellHref` is given.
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
  spellHref: SettingsMenuFacts["spellHref"] | null,
): ListedItems => {
  const actions = new Map<string, () => void>();
  const labels = new Map<string, ReactNode>();
  /** An item rendered by the shared label, its content kept by key. */
  const buildItem = (
    key: string,
    content: ReactNode,
    disabled: boolean,
    destination?: Parameters<SettingsMenuFacts["spellHref"]>[0],
  ): DropdownMenuItem => {
    labels.set(key, content);
    const item = {
      key,
      disabled,
      displayItemsType: "custom" as const,
      Component: ItemLabel,
    };
    // A disabled item leads nowhere, so before scripts it is hidden too.
    if (disabled || destination === undefined || spellHref === null) {
      return item;
    }
    const url = spellHref(destination);
    return url === null ? item : { ...item, url };
  };
  // Waiting, every item is disabled, and the reason stands first.
  const waiting: DropdownMenuEntry[] =
    reason === null
      ? []
      : [
          buildItem("reason", reason, true),
          { type: "separator", key: "separator:reason" },
        ];
  const changes = settings.flatMap(({ column, items }): DropdownMenuEntry[] => [
    ...items.map(({ id, write, disabled, change }) => {
      actions.set(id, () => {
        onChange(column.id, change);
      });
      const content = composeMessage((place) => write(place(column.header)));
      return buildItem(id, content, disabled, { column: column.id, change });
    }),
    { type: "separator", key: `separator:${column.id}` },
  ]);
  actions.set("reset", onReset);
  const reset = buildItem(
    "reset",
    messages.resetTableSettings,
    reason !== null || !resettable,
    "reset",
  );
  return { items: [...waiting, ...changes, reset], actions, labels };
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
      "DataTableSettingsMenu must be given to a DataViewsTable as its settings",
    );
  }
  const { settings, resettable, reason, hydrated, linked } = menu;
  const { onChange, onReset } = menu;
  const messages = useContext(MessagesContext);
  // Read only before scripts run: after, every item acts in place.
  const spellHref = hydrated ? null : menu.spellHref;
  const { items, actions, labels } = useMemo(
    () =>
      listItems(
        { settings, resettable, reason, onChange, onReset },
        messages,
        spellHref,
      ),
    [settings, resettable, reason, onChange, onReset, messages, spellHref],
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
  const disabled = !hydrated && !linked;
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
