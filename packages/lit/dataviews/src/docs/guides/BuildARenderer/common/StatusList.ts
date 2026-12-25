import type {
  AnyDataViewsProvider,
  DataViewsLabels,
  DataViewsMessages,
} from "@canonical/dataviews-core";
import {
  listDisplayEntries,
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
import { property } from "lit/decorators.js";
import { repeat } from "lit/directives/repeat.js";
import { DataViewsValueController } from "../../../../index.js";
import ObserveController from "./ObserveController.js";
import renderListStatus from "./renderListStatus.js";
import sheet from "./styles.css?inline";
import type { StatusListProps } from "./types.js";

/**
 * The first renderer, with the core's status: loading, failed, empty, no
 * match, and the failures that keep earlier rows in view.
 *
 * The core decides the status and which rows stay under it. The list draws
 * that answer: the status first, then the rows the entries keep.
 *
 * @experimental Pre-release: a tutorial example, not exported from the
 * package.
 */
export default class StatusList extends LitElement implements StatusListProps {
  static override readonly styles = unsafeCSS(sheet);

  @property({ attribute: false })
  provider: AnyDataViewsProvider | undefined;

  @property()
  label = "";

  @property({ attribute: false })
  nameRecord: ((record: never) => string) | undefined;

  @property({ attribute: false })
  messages: Partial<DataViewsMessages> | undefined;

  @property({ attribute: false })
  labels: DataViewsLabels | undefined;

  private readonly query = new DataViewsValueController(
    this,
    () => this.provider?.store.query.state,
  );
  private readonly result = new DataViewsValueController(
    this,
    () => this.provider?.store.result.state,
  );
  /** English, with the application's messages over it. */
  private words = resolveMessages();

  constructor() {
    super();
    new ObserveController(this, () => this.provider);
  }

  protected override shouldUpdate(): boolean {
    return (
      this.hasUpdated ||
      (this.provider !== undefined && this.nameRecord !== undefined)
    );
  }

  protected override willUpdate(changed: PropertyValues<this>): void {
    if (changed.has("messages")) {
      this.words = resolveMessages(this.messages);
    }
  }

  protected override render(): TemplateResult | typeof nothing {
    const { nameRecord, provider, words } = this;
    const query = this.query.value;
    const result = this.result.value;
    if (
      provider === undefined ||
      nameRecord === undefined ||
      query === undefined ||
      result === undefined
    ) {
      return nothing;
    }
    const { rows } = result;
    // Null while the rows speak for themselves.
    const status = resolveDisplayStatus(query, result);
    // The status entry, if any, then one entry per row the status keeps.
    const entries = listDisplayEntries({ rowIds: rows.ids, status });
    const kept = new Set(
      entries.flatMap((entry) =>
        entry.kind === "record" ? [entry.rowId] : [],
      ),
    );
    // The collection's names, with the application's labels over them.
    const { noun } = resolveLabels(provider.collection, this.labels);
    return html`<section
      aria-label=${this.label}
      aria-busy=${String(result.pendingRequestId !== null)}
    >
      ${status === null ? nothing : renderListStatus(status, words, noun)}
      <ul>${repeat(
        rows.entries.filter(({ id }) => kept.has(id)),
        ({ id }) => id,
        ({ record }) => html`<li>${nameRecord(record as never)}</li>`,
      )}</ul>
    </section>`;
  }
}

customElements.define("docs-status-list", StatusList);

declare global {
  interface HTMLElementTagNameMap {
    "docs-status-list": StatusList;
  }
}
