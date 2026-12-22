import { ContextProvider } from "@lit/context";
import type { CSSResultGroup, PropertyValues } from "lit";
import { customElement, property } from "lit/decorators.js";
import rootContext, { type RootScope } from "../context/rootContext.js";
import settingsContext from "../context/settingsContext.js";
import FilterInputsController from "../controllers/FilterInputsController.js";
import RowScopesController from "../controllers/RowScopesController.js";
import ProviderElement from "../ProviderElement.js";
import renderTable from "../templates/renderTable.js";
import type { AnyColumn } from "../types.js";
import styles from "./styles.css";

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

  @property({ type: String, attribute: "sort-control" })
  sortControl: "link" | "button" = "link";

  @property({ type: String, attribute: "selection-binding" })
  selectionBinding: "part" | "host" = "part";

  /** The sort link holding focus as the button replaces it, by its id. */
  private strandedId: string | undefined;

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
  private readonly inputs = new FilterInputsController(this);
  private own: RootScope | undefined;

  private readonly rows = new RowScopesController(
    this,
    () => this.selectionBinding === "host",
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
    this.shared.setValue(this.readScope());
    const names = (columns ?? []).map((column) => column.header);
    if (
      this.offered.value?.table !== id ||
      this.offered.value.columns.join() !== names.join()
    ) {
      this.offered.setValue({ table: id, columns: names });
    }
  }

  private readScope(): RootScope | undefined {
    const { inputs, messages, provider } = this;
    if (provider === undefined) {
      return this.root;
    }
    if (this.own?.provider !== provider) {
      this.own = {
        provider,
        messages,
        get inputs() {
          return inputs.read(provider);
        },
      };
    }
    return this.own;
  }

  protected override firstUpdated(): void {
    super.firstUpdated();
    // The shadow root's own active element: the document's names the host.
    const active = this.shadowRoot?.activeElement;
    if (this.sortControl === "button" && active?.matches("a.sort")) {
      this.strandedId = active.id;
    }
  }

  protected override updated(): void {
    super.updated();
    const button =
      this.strandedId === undefined
        ? null
        : this.renderRoot.querySelector<HTMLElement>(
            `button#${this.strandedId}`,
          );
    if (button !== null) {
      this.strandedId = undefined;
      button.focus();
    }
  }

  override render(): unknown {
    const { columns, source: provider } = this;
    if (provider === undefined || columns === undefined) {
      return undefined;
    }
    const scopes = this.rows.read(
      provider,
      columns.map((column) => column.field),
    );
    return renderTable({
      provider,
      state: provider.state.get(),
      scopes,
      rowIds: scopes.ids.get(),
      columns,
      settings: this.settings,
      label: this.label,
      messages: this.messages,
      hydrated: this.hydrated,
      sortControl: this.sortControl,
      selectionBinding: this.selectionBinding,
    });
  }
}
