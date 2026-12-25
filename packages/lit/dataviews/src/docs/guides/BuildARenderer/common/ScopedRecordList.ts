import type {
  DataViewsLabels,
  DataViewsMessages,
  SortDirection,
} from "@canonical/dataviews-core";
import {
  createRowScopes,
  listDisplayEntries,
  type RowScopes,
  resolveDisplayStatus,
  resolveLabels,
  resolveMessages,
} from "@canonical/dataviews-core/bindings";
import {
  html,
  LitElement,
  nothing,
  type PropertyValues,
  type TemplateResult,
  unsafeCSS,
} from "lit";
import { property, state } from "lit/decorators.js";
import { repeat } from "lit/directives/repeat.js";
import { DataViewsValueController } from "../../../../index.js";
import ObserveController from "./ObserveController.js";
import renderListStatus from "./renderListStatus.js";
import renderRecordItem from "./renderRecordItem.js";
import sheet from "./styles.css?inline";
import type {
  RecordListScope,
  RecordListSort,
  ScopedRecordListProps,
} from "./types.js";

/** The row scopes observe no single field: each item reads its whole record. */
const NO_FIELDS: readonly string[] = [];

/**
 * The list over a scope: the status, a checkbox per record, and a sort the
 * source can run. Each element that extends it says where its scope comes
 * from: a provider of its own, or the `ds-data-views` around it. The list does
 * not observe the provider; the standalone element does, or the root.
 *
 * @experimental Pre-release: a tutorial example, not exported from the
 * package.
 */
export default abstract class ScopedRecordList
  extends LitElement
  implements ScopedRecordListProps
{
  static override readonly styles = unsafeCSS(sheet);

  @property()
  label = "";

  @property({ attribute: false })
  nameRecord: ((record: never) => string) | undefined;

  @property({ type: Boolean })
  selectable = false;

  @property({ attribute: false })
  sortBy: RecordListSort | undefined;

  @property({ attribute: false })
  messages: Partial<DataViewsMessages> | undefined;

  @property({ attribute: false })
  labels: DataViewsLabels | undefined;

  /** False on a server, and in the first drawing, which must match it. */
  @state()
  private scripted = false;

  /** Why the last sort changed nothing, in the source's words. */
  @state()
  private refused: readonly string[] = [];

  private readonly query = new DataViewsValueController(
    this,
    () => this.scope?.store.query.state,
  );
  private readonly result = new DataViewsValueController(
    this,
    () => this.scope?.store.result.state,
  );
  private readonly ids = new DataViewsValueController(
    this,
    () => this.rowScopes?.ids,
  );
  /** English, with the application's messages over it. */
  private words = resolveMessages();
  private held:
    | {
        readonly store: RecordListScope["store"];
        readonly rowScopes: RowScopes<object>;
      }
    | undefined;

  constructor() {
    super();
    new ObserveController(this, () => this.rowScopes);
  }

  /** What the list reads and commands; undefined until there is one. */
  protected abstract get scope(): RecordListScope | undefined;

  /** One scope per row, made again for another store. */
  private get rowScopes(): RowScopes<object> | undefined {
    const store = this.scope?.store;
    if (store === undefined) {
      return undefined;
    }
    if (this.held?.store !== store) {
      this.held = {
        store,
        rowScopes: createRowScopes({
          result: store.result.state,
          selection: store.selection.state,
          fields: NO_FIELDS,
        }),
      };
    }
    return this.held.rowScopes;
  }

  protected override shouldUpdate(): boolean {
    return (
      this.hasUpdated ||
      (this.scope !== undefined && this.nameRecord !== undefined)
    );
  }

  protected override willUpdate(changed: PropertyValues<this>): void {
    if (changed.has("messages")) {
      this.words = resolveMessages(this.messages);
    }
  }

  protected override async firstUpdated(): Promise<void> {
    await this.updateComplete;
    this.scripted = true;
  }

  protected override render(): TemplateResult | typeof nothing {
    const { nameRecord, rowScopes, scope, words } = this;
    const query = this.query.value;
    const result = this.result.value;
    const ids = this.ids.value;
    if (
      scope === undefined ||
      rowScopes === undefined ||
      nameRecord === undefined ||
      query === undefined ||
      result === undefined ||
      ids === undefined
    ) {
      return nothing;
    }
    const status = resolveDisplayStatus(query, result);
    const records = listDisplayEntries({ rowIds: ids, status }).flatMap(
      (entry) => (entry.kind === "record" ? [entry] : []),
    );
    // The collection's names, with the application's labels over them.
    const { noun } = resolveLabels(scope.collection, this.labels);
    return html`<section
      aria-label=${this.label}
      aria-busy=${String(result.pendingRequestId !== null)}
    >
      ${this.scripted ? this.renderSort(scope, query.slice.sort) : nothing}
      ${status === null ? nothing : renderListStatus(status, words, noun)}
      <ul>${repeat(
        records,
        ({ id }) => id,
        ({ rowId }) =>
          renderRecordItem({
            channels: rowScopes.readRow(rowId),
            selection: scope.store.selection,
            nameRecord,
            selectable: this.selectable && this.scripted,
            messages: words,
          }),
      )}</ul>
    </section>`;
  }

  /** The sort, only where the source declares it can order by the field. */
  private renderSort(
    { capabilities, store }: RecordListScope,
    applied: readonly { readonly field: string; readonly direction: string }[],
  ): TemplateResult | typeof nothing {
    const { refused, sortBy, words } = this;
    if (
      sortBy === undefined ||
      !capabilities.sort.fields.includes(sortBy.field)
    ) {
      return nothing;
    }
    const { field, label } = sortBy;
    const current = applied.find((term) => term.field === field)?.direction;
    const renderButton = (
      direction: SortDirection,
      name: string,
    ): TemplateResult =>
      html`<button
        type="button"
        aria-pressed=${String(current === direction)}
        @click=${() => {
          this.refused = store.query
            .setSort([{ field, direction }])
            .map(({ reason }) => reason);
        }}
        >${name}</button
      >`;
    return html`<fieldset>
      <legend>${label}</legend>
      ${renderButton("asc", words.sortAscending)}${renderButton(
        "desc",
        words.sortDescending,
      )}
      <p role="status"
        >${refused.length === 0 ? nothing : words.sortRefused(refused)}</p
      >
    </fieldset>`;
  }
}
