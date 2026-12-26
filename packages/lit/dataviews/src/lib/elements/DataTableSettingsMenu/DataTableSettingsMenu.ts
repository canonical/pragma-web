import {
  html,
  isServer,
  nothing,
  type PropertyValues,
  type TemplateResult,
  unsafeCSS,
} from "lit";
import NearestController from "../../common/context/NearestController.js";
import settingsContext from "../../common/context/settingsContext.js";
import type { SettingsValue } from "../../common/context/types.js";
import ServerDrawnElement from "../../common/elements/ServerDrawnElement.js";
import MenuController from "../../common/menu/MenuController.js";
import renderDropdownMenu from "../../common/menu/renderDropdownMenu.js";
import type { MenuEntry } from "../../common/menu/types.js";
import {
  BASE,
  BUTTON,
  DATA_TABLE_SETTINGS_MENU,
  ICON,
  ICON_BUTTON,
  LAYERS,
  MENU,
  MENU_ITEM,
  PANEL,
} from "../../common/styles/constants.js";
import composeMessage from "../../common/templates/composeMessage.js";
import DataViewsValueController from "../../controllers/DataViewsValueController.js";
import hostSheet from "./styles.css?inline";
import type { DataTableSettingsMenuProps } from "./types.js";

const componentCssClassName = "ds data-table-settings-menu";

const TAG = "ds-data-table-settings-menu";
const TABLE = "ds-data-views-table";

/** The menu's id among the menus of its shadow root. */
const MENU_ID = "settings";

/** The key of the item that returns to the arrangement beneath the reader's. */
const RESET = "reset";

/** The key of the first line, which says why nothing can change yet. */
const REASON = "reason";

type Controls = SettingsValue["controls"];
type Change = Parameters<Controls["change"]>[1];

/**
 * Almost all configurable aspects of the table are available through the table
 * settings menu. This menu provides a centralized interface accessed through a
 * settings wheel (gear) icon button in the table header for column reordering,
 * column pinning, column visibility, and resetting user customizations. It also
 * links to a keyboard shortcuts reference modal.
 *
 * The table's settings: which columns show, and in what order, with no
 * pinning and no link to a keyboard shortcuts reference. A table with
 * `settings` draws it; elsewhere it draws nothing and says so once in the
 * browser's console, and on the server it throws. It takes no property: the
 * columns and the words are the table's, and the page never writes the tag, so
 * it gives the menu no class, id or style either. Before scripts run its
 * items are links to the arrangement each names, where the navigation spells
 * an address.
 *
 * `import "@canonical/dataviews-lit/DataTableSettingsMenu";`
 *
 * @implements ds:apps.subcomponent.data_table-settings_menu
 *
 * @experimental Pre-release: the whole surface is still settling, and this
 * name may change or move.
 */
export default class DataTableSettingsMenu
  extends ServerDrawnElement
  implements DataTableSettingsMenuProps
{
  static override readonly styles = [
    LAYERS,
    ...BASE,
    BUTTON,
    ICON,
    MENU,
    MENU_ITEM,
    PANEL,
    ICON_BUTTON,
    DATA_TABLE_SETTINGS_MENU,
    unsafeCSS(hostSheet),
  ];

  private readonly table = new NearestController<SettingsValue>(this, {
    context: settingsContext,
    provider: TABLE,
    describe: () =>
      `<${TAG}> is drawn by a <${TABLE}> with settings: it is in none. It draws nothing.`,
  });
  // The columns alone: the table observes their machine, and draws itself.
  private readonly columns = new DataViewsValueController(
    this,
    () => this.table.value?.controls.state,
  );
  private readonly menus = new MenuController(this);
  private tookOver = false;
  /** What a server's page was drawn from, for the one drawing over it. */
  private served: ReturnType<SettingsValue["readServed"]> | undefined;

  /**
   * Nothing is drawn, and above all nothing is hydrated, before the table
   * has answered. A menu that lost its table is drawn once more, empty.
   */
  protected override shouldUpdate(_changed: PropertyValues): boolean {
    return this.table.value !== undefined || this.hasUpdated;
  }

  /** A server runs this and no `shouldUpdate`, and nothing comes later there. */
  protected override willUpdate(_changed: PropertyValues): void {
    this.table.assertAnswered();
    if (this.scripted && !this.tookOver) {
      // A reader may have opened the menu before scripts ran.
      this.tookOver = true;
      this.served = undefined;
      this.menus.takeOver(
        MENU_ID,
        this.listEntries().flatMap((entry) =>
          entry.kind === "item" ? [entry.key] : [],
        ),
      );
    }
  }

  protected override render(): TemplateResult | typeof nothing {
    const { value } = this.table;
    const state = this.readColumns()?.state.get();
    if (value === undefined || state === undefined) {
      return nothing;
    }
    const { scripted } = this;
    return html`${renderDropdownMenu(this.menus, {
      id: MENU_ID,
      icon: "settings",
      className: componentCssClassName,
      triggerLabel: value.scope.messages.tableSettings,
      // With no address no link leads anywhere before scripts run: the
      // button waits, keeping its name and its place.
      disabled: !scripted && !state.linked,
      scripted,
      entries: this.listEntries(),
      onSelect: (key) => this.choose(key),
    })}`;
  }

  /**
   * The menu's entries: why nothing can change yet, above; each column's
   * changes, worded around its heading; then the reset. Before scripts run
   * each carries the address it leads to, where there is one. None gives
   * words: a heading need not be text, so no typed letter finds an item.
   */
  private listEntries(): readonly MenuEntry[] {
    const { value } = this.table;
    const controls = this.readColumns();
    if (value === undefined || controls === undefined) {
      return [];
    }
    const { scope } = value;
    const { settings, resettable, waiting } = controls.state.get();
    const link = (
      disabled: boolean,
      destination: Parameters<Controls["spellHref"]>[0],
    ): { readonly href?: string } => {
      // A disabled item leads nowhere, so before scripts it is hidden too.
      const href =
        this.scripted || disabled ? null : controls.spellHref(destination);
      return href === null ? {} : { href };
    };
    return [
      ...(waiting === null
        ? []
        : ([
            { kind: "item", key: REASON, label: waiting, disabled: true },
            { kind: "separator", key: `separator:${REASON}` },
          ] as const)),
      ...settings.flatMap(({ column, items }): MenuEntry[] => [
        ...items.map(
          ({ id, write, disabled, change }): MenuEntry => ({
            kind: "item",
            key: id,
            label: composeMessage((place) => write(place(column.header))),
            disabled,
            ...link(disabled, { column: column.id, change }),
          }),
        ),
        { kind: "separator", key: `separator:${column.id}` },
      ]),
      {
        kind: "item",
        key: RESET,
        label: scope.messages.resetTableSettings,
        disabled: waiting !== null || !resettable,
        ...link(waiting !== null || !resettable, RESET),
      },
    ];
  }

  /**
   * The columns this drawing reads. The one that takes over a server's page
   * reads them as the server did: the table may have observed its machine
   * by then, and an observed machine spells no link.
   */
  private readColumns(): ReturnType<SettingsValue["readServed"]> | undefined {
    const { value } = this.table;
    if (value === undefined || isServer || this.scripted) {
      return value?.controls;
    }
    this.served ??= value.readServed();
    return this.served;
  }

  /** Make the change an item names, or return to what stood beneath. */
  private choose(key: string): void {
    const controls = this.table.value?.controls;
    if (controls === undefined) {
      return;
    }
    if (key === RESET) {
      controls.reset();
      return;
    }
    for (const { column, items } of controls.state.get().settings) {
      const item = items.find(({ id }) => id === key);
      if (item !== undefined) {
        controls.change(column.id, item.change as Change);
        return;
      }
    }
  }
}

customElements.define(TAG, DataTableSettingsMenu);
