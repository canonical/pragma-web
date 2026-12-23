import {
  assertInvariant,
  type ColumnControlsConfig,
  createColumnControls,
  createSortControls,
} from "@canonical/dataviews-core/bindings";
import { watchTabStops } from "@canonical/dataviews-core/focus";
import { ContextProvider } from "@lit/context";
import type { CSSResultGroup, PropertyValues } from "lit";
import { customElement, property, state } from "lit/decorators.js";
import rootContext from "../context/rootContext.js";
import MachineController from "../controllers/MachineController.js";
import GeometryController from "../controllers/GeometryController.js";
import RowScopesController from "../controllers/RowScopesController.js";
import ProviderElement from "../ProviderElement.js";
import renderTable from "../templates/renderTable.js";
import type { AnyColumn, DrawnColumn } from "../types.js";
import "../ResizeHandle/ResizeHandle.js";
import styles from "./styles.css";

const NO_CONFIG = {};

type Config = ColumnControlsConfig<DrawnColumn, string>;

/** The whole table in one shadow root. */
@customElement("ds-data-table")
export default class DataTable extends ProviderElement {
  static override styles: CSSResultGroup = styles;

  /** Undefined until the page has them: the table waits. */
  @property({ attribute: false })
  columns: readonly AnyColumn[] | undefined;

  /** Draws the settings menu, whose changes are kept under the id. */
  @property({ type: Boolean, reflect: true })
  settings = false;

  @property({ attribute: false })
  selectable = true;

  @property({ type: String })
  label = "";

  /**
   * The table is the root of what its cells and its settings draw: with a
   * provider of its own they follow it, and never a root further out.
   */
  private readonly shared = new ContextProvider(this, {
    context: rootContext,
  });
  private readonly rows = new RowScopesController(this);
  private readonly controls = new MachineController(
    this,
    (scope, config: Config) =>
      // biome-ignore lint/suspicious/noExplicitAny: a provider is invariant in its fields and rows
      createColumnControls<any, any, string, DrawnColumn>(scope, config),
    {
      scope: () => this.scope,
      config: () => this.readConfig(),
      part: () => this.renderRoot.querySelector("thead"),
      onlyIfLost: true,
    },
  );
  private readonly sort = new MachineController(
    this,
    (scope) => {
      const controls = assertInvariant(this.controls.machine, "the same scope");
      return createSortControls(scope, { columns: controls.state });
    },
    {
      scope: () => this.scope,
      config: () => NO_CONFIG,
      part: () => this.renderRoot.querySelector("thead"),
    },
  );
  private readonly geometry = new GeometryController(this, () =>
    assertInvariant(this.controls.machine, "a drawn table").state.get(),
  );
  /** Measured once drawn; before, only links are tab stops. */
  @state()
  private hasTabStop: boolean | undefined;
  private stopWatching: (() => void) | undefined;
  private config: (Config & { readonly read: readonly unknown[] }) | undefined;

  static override get observedAttributes(): string[] {
    return [...super.observedAttributes, "id"];
  }

  /**
   * The host's own id, read from its attribute: Lit's server DOM does not
   * reflect the property.
   */
  override get id(): string {
    return this.getAttribute("id") ?? "";
  }
  override set id(id: string) {
    this.setAttribute("id", id);
  }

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

  protected override shouldUpdate(changed: PropertyValues): boolean {
    return (
      super.shouldUpdate(changed) &&
      (this.columns !== undefined || this.hasUpdated)
    );
  }

  protected override willUpdate(changed: PropertyValues): void {
    super.willUpdate(changed);
    const { id, settings } = this;
    if (settings && id === "") {
      throw new Error(
        "<ds-data-table> needs an id with settings: they are kept under it",
      );
    }
    this.shared.setValue(this.scope);
  }

  protected override updated(): void {
    super.updated();
    const table = this.renderRoot.querySelector("table");
    if (table !== null && this.isConnected) {
      this.stopWatching ??= watchTabStops(table, (hasTabStop) => {
        this.hasTabStop = hasTabStop;
      });
    }
  }

  override disconnectedCallback(): void {
    super.disconnectedCallback();
    this.stopWatching?.();
    this.stopWatching = undefined;
  }

  /** The columns as the machine takes them, under their labels in force. */
  private readConfig(): Config {
    const { columns = [], id, scope } = this;
    const read = [columns, id, scope?.names];
    if (this.config?.read.every((one, at) => one === read[at])) {
      return this.config;
    }
    this.config = {
      read,
      table: id === "" ? undefined : id,
      columns: columns.map((column) => {
        const id = assertInvariant(
          column.id ?? column.field,
          "a column has a field or an id",
        );
        const label = scope?.names.readFieldLabel(column.field ?? id) ?? id;
        return { ...column, id, header: column.header ?? label };
      }),
      sayHeading: ({ header }, write) => write(header),
    };
    return this.config;
  }

  override render(): unknown {
    const { hydrated, label, scope, selectable, settings } = this;
    if (scope === undefined || this.columns === undefined) {
      return undefined;
    }
    const sort = assertInvariant(this.sort.machine, "a scope was given");
    const controls = assertInvariant(
      this.controls.machine,
      "a scope was given",
    );
    // Every column's, hidden ones too: showing one mints no scopes again.
    const { headings, linked, settings: declared } = controls.state.get();
    const scopes = this.rows.read(
      scope.provider,
      declared.map(({ column: { field, id } }) => field ?? id),
    );
    return renderTable({
      scope,
      scopes,
      sort,
      controls,
      selectable,
      settings,
      label,
      hydrated,
      template: this.geometry.template,
      widths: this.geometry.widths,
      hasTabStop:
        this.hasTabStop ??
        ((settings && linked) ||
          (sort.state.get().linked &&
            headings.some(({ sortable }) => sortable))),
    });
  }
}
