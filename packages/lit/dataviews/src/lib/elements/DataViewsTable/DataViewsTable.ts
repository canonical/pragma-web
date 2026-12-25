/*
 * Past the size a file usually keeps: one element is the table's one shadow
 * root, and what it joins is its own state: the machines of its columns and
 * of its sort, the scopes of its rows, the menus, the handles and the
 * geometry, each told of the others, the settings it offers the menu it
 * draws, and the body a virtualization mounts in place of its rows. The
 * templates and the controllers that stand without that state are in
 * `common/`.
 */
import type { DisplayStatus } from "@canonical/dataviews-core";
import {
  areDisplayStatusesEqual,
  assertColumnsOver,
  type ColumnControlsConfig,
  createColumnControls,
  createMemoryPresentation,
  createSortControls,
  listDisplayEntries,
  resolveDisplayStatus,
} from "@canonical/dataviews-core/bindings";
import { watchTabStops } from "@canonical/dataviews-core/focus";
import { ContextProvider } from "@lit/context";
import {
  html,
  isServer,
  nothing,
  type PropertyValues,
  type TemplateResult,
  unsafeCSS,
} from "lit";
import { property } from "lit/decorators.js";
import { repeat } from "lit/directives/repeat.js";
import type { DeclaredColumns } from "../../columns/index.js";
import rootContext from "../../common/context/rootContext.js";
import settingsContext from "../../common/context/settingsContext.js";
import type { RootValue, SettingsValue } from "../../common/context/types.js";
import GeometryController from "../../common/controllers/GeometryController.js";
import MachineController from "../../common/controllers/MachineController.js";
import RowScopesController from "../../common/controllers/RowScopesController.js";
import PartElement from "../../common/elements/PartElement.js";
import MenuController from "../../common/menu/MenuController.js";
import {
  ANNOUNCER,
  ASSISTIVE_TEXT,
  BASE,
  BUTTON,
  CHECKBOX_INPUT,
  DATA_TABLE,
  ICON,
  ICON_BUTTON,
  LAYERS,
  MENU,
  MENU_ITEM,
  PANEL,
} from "../../common/styles/constants.js";
import composeMessage from "../../common/templates/composeMessage.js";
import renderAnnouncer from "../../common/templates/renderAnnouncer.js";
import DataViewsValueController from "../../controllers/DataViewsValueController.js";
import type { Renderable } from "../../types.js";
import { VIRTUALIZED } from "../../virtualization/constants.js";
import type {
  DataTableVirtualization,
  VirtualBody,
} from "../../virtualization/types.js";
import ColumnResizeController from "./common/ColumnResizeController.js";
import renderHeaderCell from "./common/renderHeaderCell.js";
import renderRow from "./common/renderRow.js";
import renderSelectAllCell from "./common/renderSelectAllCell.js";
import renderStatusRow from "./common/renderStatusRow.js";
import type { HeadedColumn, TableView } from "./common/types.js";
import hostSheet from "./styles.css?inline";
import type { DataViewsTableProps } from "./types.js";

const componentCssClassName = "ds data-table";
const tableCssClassName = "table dense";

const TAG = "ds-data-views-table";

type Config = ColumnControlsConfig<HeadedColumn, string | TemplateResult>;

const NO_CONFIG = {};

/** Whether the browser places a popover by the element that opened it. */
const canAnchorPopover = (node: HTMLElement): boolean =>
  typeof node.showPopover === "function" &&
  typeof globalThis.CSS?.supports === "function" &&
  CSS.supports("position-area", "block-end center");

/**
 * The data table presents structured data in rows and columns, with sorting,
 * row selection, inline editing, column management and grouping. It suits
 * application products where users work with medium to large datasets, and it
 * adapts across viewport sizes. Use it for machine inventories, user lists and
 * job histories, where users compare records attribute by attribute. Each of
 * its parts is documented as a separate subcomponent.
 *
 * The table: the records of the page in columns, inside a root or over a
 * provider of its own. A cell's own parts are the page's to style too. To cap
 * the table's height, the page sets `max-block-size` on the element, and the
 * rows scroll inside. No inline editing or grouping yet.
 *
 * `import "@canonical/dataviews-lit/DataViewsTable";`
 *
 * @csspart table - The `<table>` itself, which scrolls its rows:
 * `ds-data-views-table::part(table)` gives it a greatest height of its own.
 * @attr {string} id - What the table's settings are kept under, as
 * `table.<id>.*`, the id URI-encoded: `a.b` gives `table.a%2Eb.order`, and
 * `order` gives `table.%6Frder.order`. Required with `settings`; an empty id
 * counts as none.
 *
 * @implements ds:apps.pattern.datatable
 *
 * @experimental Pre-release: the whole surface is still settling, and this
 * name may change or move.
 */
export default class DataViewsTable
  extends PartElement
  implements DataViewsTableProps
{
  static override readonly styles = [
    LAYERS,
    ...BASE,
    BUTTON,
    ICON,
    CHECKBOX_INPUT,
    DATA_TABLE,
    ANNOUNCER,
    ASSISTIVE_TEXT,
    MENU,
    MENU_ITEM,
    PANEL,
    ICON_BUTTON,
    unsafeCSS(hostSheet),
  ];

  /** The host's own id is followed: the settings are kept under it. */
  static override get observedAttributes(): string[] {
    // biome-ignore lint/complexity/noThisInStatic: Lit lists the attributes of the class the getter is read on, which the base class's name would not be
    return [...super.observedAttributes, "id"];
  }

  /**
   * The columns, in declared order: the list `createColumns` returned, itself.
   * Anything else, a copy included, throws when the table draws, and so does a
   * list declared over another collection than the provider's, which names its
   * fields. Undefined until the page has them: the table waits, and leaves a
   * server's markup as it is. Property only.
   */
  @property({ attribute: false })
  columns: DeclaredColumns<never> | undefined;

  /**
   * The table's accessible name: without one the table throws when it draws.
   * Attribute `label`.
   */
  @property()
  label = "";

  /**
   * Draws a leading column of checkboxes over the provider's selection.
   * Attribute `selectable`, reflected.
   */
  @property({ type: Boolean, reflect: true })
  selectable = false;

  /**
   * Names a record's checkbox, and its row where a column heads it, over the
   * row header's text; a blank name counts as none. Compared by identity, so
   * define it once. An element knows no record type, so annotate the parameter:
   * a wrong one is not refused, and reads undefined. Property only.
   */
  @property({ attribute: false })
  getRowLabel: ((record: never, rowId: string) => string) | undefined;

  /** What a status says, in place of its message. Property only. */
  @property({ attribute: false })
  renderStatus: ((status: DisplayStatus) => Renderable) | undefined;

  /**
   * Mounts only the rows near the viewport, from `virtualizeRows`. Property
   * only.
   */
  @property({ attribute: false })
  virtualization: DataTableVirtualization | undefined;

  /**
   * Draws the settings cell, and `ds-data-table-settings-menu` in it: the page
   * imports the menu's entry, or the cell stays empty. With `settings` and no
   * `id` on the element the table throws when it draws. Attribute `settings`,
   * reflected.
   */
  @property({ type: Boolean, reflect: true })
  settings = false;

  /**
   * The table is the root of what it draws: its cells' own elements read the
   * provider it draws from, never one further out.
   */
  private readonly shared = new ContextProvider(this, { context: rootContext });
  /** What the settings menu the table draws reads: none without settings. */
  private readonly offered = new ContextProvider(this, {
    context: settingsContext,
  });
  private readonly query = new DataViewsValueController(
    this,
    () => this.scope?.provider.store.query.state,
  );
  private readonly result = new DataViewsValueController(
    this,
    () => this.scope?.provider.store.result.state,
  );
  /** A table over its own provider speaks through a region of its own. */
  private readonly said = new DataViewsValueController(this, () =>
    this.isOwnRoot ? this.scope?.announcer.state : undefined,
  );
  private readonly controls = new MachineController(
    this,
    (scope: RootValue, config: Config) =>
      createColumnControls<string | TemplateResult, HeadedColumn>(
        scope,
        config,
      ),
    {
      scope: () => (this.columns === undefined ? undefined : this.scope),
      config: () => this.readConfig(),
      part: () => this.renderRoot.querySelector("thead"),
      isScripted: () => this.scripted,
      // Focus moves only where hiding a column lost it.
      onlyIfLost: true,
    },
  );
  private readonly sort = new MachineController(
    this,
    (scope: RootValue) =>
      createSortControls(scope, { columns: this.controls.machine?.state }),
    {
      scope: () => (this.columns === undefined ? undefined : this.scope),
      config: () => NO_CONFIG,
      part: () => this.renderRoot.querySelector("thead"),
      isScripted: () => this.scripted,
    },
  );
  private readonly rows = new RowScopesController(this);
  private readonly menus = new MenuController(this);
  private readonly resizes = new ColumnResizeController(this);
  private readonly geometry = new GeometryController(this, () => {
    const state = this.controls.machine?.state.get();
    return state === undefined
      ? undefined
      : {
          geometry: state.geometry,
          columns: state.shown.map(({ id }) => id),
        };
  });
  /** Where a table without an id keeps its arrangement, for the mount. */
  private readonly preferences = createMemoryPresentation();
  private config: (Config & { readonly read: readonly unknown[] }) | undefined;
  private status: DisplayStatus | null = null;
  /** Whether Tab reaches anything in the table, once that is measured. */
  private hasTabStop: boolean | undefined;
  private watched: HTMLElement | null = null;
  private stopWatching: (() => void) | undefined;
  /** The body of the descriptor in force: made once for each descriptor. */
  private virtual:
    | { readonly of: DataTableVirtualization; readonly body: VirtualBody }
    | undefined;
  /** The reason shown as a popover, by the heading it stands under. */
  private readonly shownReasons = new WeakSet<HTMLElement>();

  override attributeChangedCallback(
    name: string,
    previous: string | null,
    next: string | null,
  ): void {
    super.attributeChangedCallback(name, previous, next);
    if (name === "id" && previous !== next) {
      this.requestUpdate();
    }
  }

  override disconnectedCallback(): void {
    super.disconnectedCallback();
    this.stopWatching?.();
    this.stopWatching = undefined;
    this.watched = null;
  }

  /** Until the page has the columns the table waits, as it does for a root. */
  protected override shouldUpdate(changed: PropertyValues): boolean {
    return (
      super.shouldUpdate(changed) &&
      (this.columns !== undefined || this.hasUpdated)
    );
  }

  /**
   * No template checks a property, so the table does as it draws, on a server
   * too.
   *
   * @throws Without a label; over columns `createColumns` did not make, or
   * declared for another collection; and with `settings` and no `id`.
   */
  protected override willUpdate(changed: PropertyValues): void {
    super.willUpdate(changed);
    const { columns, scope } = this;
    this.shared.setValue(scope);
    if (scope === undefined || columns === undefined) {
      this.offered.setValue(undefined);
      return;
    }
    if (this.label.trim() === "") {
      throw new Error(`<${TAG}> requires a label: it is the table's name`);
    }
    if (this.settings && this.readId() === undefined) {
      throw new Error(
        `<${TAG}> takes an id with settings: its settings are kept under it`,
      );
    }
    assertColumnsOver(columns, scope.provider.collection, `<${TAG}>`);
    this.offered.setValue(this.readSettings(scope));
  }

  protected override render(): TemplateResult | typeof nothing {
    const { scope } = this;
    const controls = this.controls.machine;
    const sort = this.sort.machine;
    if (scope === undefined || controls === undefined || sort === undefined) {
      return nothing;
    }
    const { provider } = scope;
    const { headings, settings, shown } = controls.state.get();
    const query = provider.store.query.state.get();
    const result = provider.store.result.state.get();
    // Every declared column's field, the hidden ones too: showing a column
    // makes no row's channels again.
    const scopes = this.rows.read(
      provider,
      settings.map(({ column: { field, id } }) => field ?? id),
    );
    const resolved = resolveDisplayStatus(query, result);
    // The status that says the same keeps its identity, and its row.
    this.status =
      resolved !== null &&
      this.status !== null &&
      areDisplayStatusesEqual(this.status, resolved)
        ? this.status
        : resolved;
    const entries = listDisplayEntries({
      rowIds: scopes.ids.get(),
      status: this.status,
    });
    const view: TableView = {
      scope,
      scripted: this.scripted,
      controls,
      sort,
      scopes,
      menus: this.menus,
      resizes: this.resizes,
      widths: this.geometry.widths,
      selectable: this.selectable,
      getRowLabel: this.getRowLabel,
      renderStatus: this.renderStatus,
      span: Number(this.selectable) + shown.length + Number(this.settings),
    };
    // A table that scrolls is a tab stop itself while nothing in it is one:
    // before that is measured, only links are.
    const hasLinks =
      sort.state.get().linked &&
      (this.settings || headings.some(({ sortable }) => sortable));
    const { template } = this.geometry;
    const virtual = this.readVirtualBody();
    // A table that leaves rows out says how many there are, and where each
    // one it draws stands among them.
    const mounted = virtual?.read(entries, {
      model: result.rows,
      tracks: template,
    });
    const padding = [
      mounted?.before ? `padding-block-start: ${mounted.before}px` : undefined,
      mounted?.after ? `padding-block-end: ${mounted.after}px` : undefined,
    ].filter(Boolean);
    return html`<div class=${componentCssClassName}>
      <table
        part="table"
        class=${
          // A virtualized table is its own bounded scroll viewport.
          mounted === undefined
            ? tableCssClassName
            : `${tableCssClassName} bounded`
        }
        tabindex=${(this.hasTabStop ?? hasLinks) ? "-1" : "0"}
        style=${template === undefined ? nothing : `--data-table-columns: ${template}`}
        aria-label=${this.label}
        aria-busy=${String(result.pendingRequestId !== null)}
        aria-rowcount=${mounted === undefined ? nothing : entries.length + 1}
      >
        <thead class="header">
          <tr class="row" aria-rowindex=${mounted === undefined ? nothing : "1"}>
            ${this.selectable ? renderSelectAllCell(view) : nothing}${repeat(
              headings,
              ({ column }) => column.id,
              (heading, position) => renderHeaderCell(view, heading, position),
            )}${this.settings ? this.renderSettingsCell() : nothing}
          </tr>
        </thead>
        <tbody
          class="ds data-table-body"
          aria-busy=${mounted === undefined ? nothing : String(mounted.measuring)}
          style=${padding.length === 0 ? nothing : padding.join("; ")}
        >
          ${
            mounted === undefined
              ? repeat(
                  entries,
                  ({ id }) => id,
                  (entry) =>
                    entry.kind === "status"
                      ? renderStatusRow(view, entry.status)
                      : renderRow(view, entry.rowId, entry.index),
                )
              : repeat(
                  mounted.rows,
                  ({ entry }) => entry.id,
                  ({ entry, gap }) =>
                    entry.kind === "status"
                      ? renderStatusRow(view, entry.status, entry.index)
                      : renderRow(view, entry.rowId, entry.index, { gap }),
                )
          }
        </tbody>
      </table>
      ${this.isOwnRoot ? renderAnnouncer(this.said.value ?? []) : nothing}
    </div>`;
  }

  protected override updated(changed: PropertyValues): void {
    super.updated(changed);
    if (isServer) {
      return;
    }
    const table = this.renderRoot.querySelector("table");
    if (table !== this.watched) {
      this.stopWatching?.();
      this.watched = table;
      this.stopWatching =
        table === null || !this.isConnected
          ? undefined
          : watchTabStops(table, (hasTabStop) => {
              if (hasTabStop !== this.hasTabStop) {
                this.hasTabStop = hasTabStop;
                this.requestUpdate();
              }
            });
    }
    this.showReasons();
  }

  /** The host's id, by its attribute: a server's element has no property. */
  private readId(): string | undefined {
    const id = this.getAttribute("id");
    return id === null || id === "" ? undefined : id;
  }

  /** What the columns' machine takes: the same object until it changes. */
  private readConfig(): Config {
    const { columns = [], scope } = this;
    const id = this.readId();
    const read = [columns, id, scope?.names];
    if (this.config?.read.every((one, at) => one === read[at])) {
      return this.config;
    }
    const config: Config & { readonly read: readonly unknown[] } = {
      read,
      table: id,
      preferences: this.preferences,
      // A column with no heading of its own takes its field's label.
      columns: columns.map((column) => ({
        ...column,
        header:
          column.header ??
          scope?.names.readFieldLabel(column.field ?? column.id) ??
          column.id,
      })),
      sayHeading: (
        { header }: HeadedColumn,
        write: (heading: string) => string,
      ) => composeMessage((place) => write(place(header))),
    };
    this.config = config;
    return config;
  }

  /**
   * The virtual body of the descriptor the table holds: the descriptor
   * brings its implementation, of which the table itself loads nothing.
   */
  private readVirtualBody(): VirtualBody | undefined {
    const { virtualization } = this;
    if (this.virtual?.of !== virtualization) {
      this.virtual?.body.release();
      this.virtual =
        virtualization === undefined
          ? undefined
          : {
              of: virtualization,
              body: virtualization[VIRTUALIZED].createBody({
                host: this,
                readBody: () => this.renderRoot.querySelector("tbody"),
                isScripted: () => this.scripted,
              }),
            };
    }
    return this.virtual?.body;
  }

  /** What the settings menu reads: the same object until it changes. */
  private readSettings(scope: RootValue): SettingsValue | undefined {
    const controls = this.settings ? this.controls.machine : undefined;
    if (controls === undefined) {
      return undefined;
    }
    const held = this.offered.value;
    return held?.scope === scope && held.controls === controls
      ? held
      : {
          scope,
          controls,
          readServed: () =>
            createColumnControls<string | TemplateResult, HeadedColumn>(
              scope,
              this.readConfig(),
            ),
        };
  }

  /**
   * The cell beside the columns that holds the settings menu. The table draws
   * the menu's tag: the page imports its entry, or the cell stays empty.
   */
  private renderSettingsCell(): TemplateResult {
    return html`<th
      scope="col"
      data-control="settings"
      class="ds data-table-settings-cell"
    ><ds-data-table-settings-menu></ds-data-table-settings-menu></th>`;
  }

  /**
   * Why a sort did nothing stands under its heading, as a popover the
   * browser places by the cell, where it can; elsewhere it is plain text.
   */
  private showReasons(): void {
    for (const reason of this.renderRoot.querySelectorAll<HTMLElement>(
      ".sort-reason",
    )) {
      if (!canAnchorPopover(reason)) {
        return;
      }
      const standing = reason.textContent !== "";
      const shown = this.shownReasons.has(reason);
      const cell = reason.closest("th");
      if (standing && !shown && cell !== null) {
        reason.showPopover({ source: cell });
        this.shownReasons.add(reason);
      } else if (!standing && shown) {
        reason.hidePopover();
        this.shownReasons.delete(reason);
      }
    }
  }
}

customElements.define(TAG, DataViewsTable);
