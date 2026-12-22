import type { CSSResultGroup, PropertyValues } from "lit";
import { customElement, property } from "lit/decorators.js";
import RowScopesController from "../controllers/RowScopesController.js";
import ProviderElement from "../ProviderElement.js";
import renderTable from "../templates/renderTable.js";
import type { AnyColumn } from "../types.js";
import styles from "./styles.css";

/** The whole table in one shadow root. */
@customElement("ds-data-table")
export default class DataTable extends ProviderElement {
  static override styles: CSSResultGroup = styles;

  @property({ attribute: false })
  columns: readonly AnyColumn[] = [];

  @property({ type: String })
  label = "";

  @property({ type: String, attribute: "sort-control" })
  sortControl: "link" | "button" = "link";

  @property({ type: String, attribute: "selection-binding" })
  selectionBinding: "part" | "host" = "part";

  /** The sort link holding focus as the button replaces it, by its id. */
  private strandedId: string | undefined;

  private readonly rows = new RowScopesController(
    this,
    () => this.selectionBinding === "host",
  );

  protected override shouldUpdate(changed: PropertyValues): boolean {
    return super.shouldUpdate(changed) && this.columns.length > 0;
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
    const provider = this.source;
    if (provider === undefined) {
      return undefined;
    }
    const scopes = this.rows.read(
      provider,
      this.columns.map((column) => column.field),
    );
    return renderTable({
      provider,
      state: provider.state.get(),
      scopes,
      rowIds: scopes.ids.get(),
      columns: this.columns,
      label: this.label,
      messages: this.messages,
      hydrated: this.hydrated,
      sortControl: this.sortControl,
      selectionBinding: this.selectionBinding,
    });
  }
}
