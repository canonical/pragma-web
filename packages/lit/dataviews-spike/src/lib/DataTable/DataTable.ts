import {
  assertInvariant,
  createSortControls,
} from "@canonical/dataviews-core/bindings";
import { ContextProvider } from "@lit/context";
import type { CSSResultGroup, PropertyValues } from "lit";
import { customElement, property } from "lit/decorators.js";
import rootContext from "../context/rootContext.js";
import settingsContext from "../context/settingsContext.js";
import MachineController from "../controllers/MachineController.js";
import RowScopesController from "../controllers/RowScopesController.js";
import ProviderElement from "../ProviderElement.js";
import renderTable from "../templates/renderTable.js";
import type { AnyColumn, DrawnColumn } from "../types.js";
import styles from "./styles.css";

const NO_CONFIG = {};

/** The whole table in one shadow root. */
@customElement("ds-data-table")
export default class DataTable extends ProviderElement {
  static override styles: CSSResultGroup = styles;

  /** Undefined until the page has them: the table waits. */
  @property({ attribute: false })
  columns: readonly AnyColumn[] | undefined;

  /** Draws the settings cell, and in it the menu the page imports. */
  @property({ type: Boolean, reflect: true })
  settings = false;

  @property({ type: String })
  label = "";

  /**
   * The table is the root of what its cells and its settings draw: with a
   * provider of its own they follow it, and never a root further out.
   */
  private readonly shared = new ContextProvider(this, {
    context: rootContext,
  });
  private readonly offered = new ContextProvider(this, {
    context: settingsContext,
  });
  private readonly rows = new RowScopesController(this);
  private readonly sort = new MachineController(
    this,
    (scope) => createSortControls(scope),
    {
      scope: () => this.scope,
      config: () => NO_CONFIG,
      part: () => this.renderRoot.querySelector("thead"),
      onlyIfLost: true,
    },
  );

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
    const { columns, id, settings } = this;
    if (settings && id === "") {
      throw new Error(
        "<ds-data-table> needs an id with settings: they are kept under it",
      );
    }
    this.shared.setValue(this.scope);
    const names = (columns ?? []).map(({ header, id, field }) =>
      String(header ?? id ?? field),
    );
    if (
      this.offered.value?.table !== id ||
      this.offered.value.columns.join() !== names.join()
    ) {
      this.offered.setValue({ table: id, columns: names });
    }
  }

  /** Each column under its id, and under its field's label where it has none. */
  private readColumns(): readonly DrawnColumn[] {
    return (this.columns ?? []).map((column) => {
      const id = assertInvariant(
        column.id ?? column.field,
        "a column has a field or an id",
      );
      const label = this.scope?.names.readFieldLabel(column.field ?? id);
      return { ...column, id, header: column.header ?? label ?? id };
    });
  }

  override render(): unknown {
    const { hydrated, label, scope, settings } = this;
    const sort = this.sort.machine;
    if (
      scope === undefined ||
      sort === undefined ||
      this.columns === undefined
    ) {
      return undefined;
    }
    const columns = this.readColumns();
    const scopes = this.rows.read(
      scope.provider,
      columns.map(({ field, id }) => field ?? id),
    );
    return renderTable({
      scope,
      scopes,
      sort,
      columns,
      settings,
      label,
      hydrated,
    });
  }
}
