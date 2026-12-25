import type { DisplayStatus } from "@canonical/dataviews-core";
import {
  areDisplayStatusesEqual,
  assertColumnsOver,
  describeStatus,
  listDisplayEntries,
  resolveDisplayStatus,
} from "@canonical/dataviews-core/bindings";
import {
  html,
  nothing,
  type PropertyValues,
  type TemplateResult,
  unsafeCSS,
} from "lit";
import { property } from "lit/decorators.js";
import { repeat } from "lit/directives/repeat.js";
import type { DeclaredColumns } from "../../columns/index.js";
import RowScopesController from "../../common/controllers/RowScopesController.js";
import PartElement from "../../common/elements/PartElement.js";
import {
  ASSISTIVE_TEXT,
  BASE,
  CHECKBOX_INPUT,
  LAYERS,
} from "../../common/styles/constants.js";
import renderStatusItem from "../../common/templates/renderStatusItem.js";
import DataViewsValueController from "../../controllers/DataViewsValueController.js";
import type { Renderable } from "../../types.js";
import renderCard from "./common/renderCard.js";
import renderSelectAll from "./common/renderSelectAll.js";
import type { CardColumn, CardsView } from "./common/types.js";
import provisionalSheet from "./provisional.css?inline";
import hostSheet from "./styles.css?inline";
import type { DataViewsCardsProps } from "./types.js";

const componentCssClassName = "ds data-cards";

const TAG = "ds-data-views-cards";

/**
 * The records of the page as cards, inside a root or over a provider of
 * their own: one card for each record, headed and named by its title column,
 * with the other columns listed beneath it. The cards are a list, read in
 * order.
 *
 * They read what the table reads, the rows, the core's status and the
 * selection, so a record selected on a card is selected in every table over
 * the provider, and a column's `cell` draws on a card as it does in a table's
 * cell. They neither sort nor page: the sort panel and the pagination stand
 * beside them.
 *
 * With `selectable`, each card carries its checkbox, and one above the cards
 * selects or clears every card on the page, leaving a selection made elsewhere
 * alone. The core's status shows above the cards, as the table's does: in place
 * of them when there is nothing to show, and over them when they no longer
 * answer the query.
 *
 * Every word they say comes from `messages`, over English; the columns and the
 * records are the application's own. Inside a root they take the root's words
 * instead.
 *
 * Before scripts run the cards are a plain list a server draws, with the rows
 * of the address's query and native checkboxes that wait for scripts.
 *
 * A prototype: no entry of the package exports them, and they may change or be
 * withdrawn. A story or a test imports them from
 * `src/lib/elements/DataViewsCards`.
 *
 * @experimental A prototype that no entry of the package exports: its shape
 * may change, or it may be withdrawn.
 */
export default class DataViewsCards
  extends PartElement
  implements DataViewsCardsProps
{
  static override readonly styles = [
    LAYERS,
    ...BASE,
    CHECKBOX_INPUT,
    ASSISTIVE_TEXT,
    unsafeCSS(provisionalSheet),
    unsafeCSS(hostSheet),
  ];

  /**
   * What each card shows, in order: the list `createColumns` returned, itself
   * and no copy of it. The column `titleColumn` names heads the card; the rest
   * are listed beneath it, each under its heading. Undefined until the page has
   * them: the cards wait, and leave a server's markup as it is. Property only.
   */
  @property({ attribute: false })
  columns: DeclaredColumns<never> | undefined;

  /**
   * The id of the column that heads each card and names it: the card, and its
   * checkbox, are named for this column's value. The element's own `title` is
   * the platform's tooltip, so the column is named by another property.
   * Attribute `title-column`.
   */
  @property({ attribute: "title-column" })
  titleColumn = "";

  /**
   * The cards' accessible name: without one they throw when they draw.
   * Attribute `label`.
   */
  @property()
  label = "";

  /**
   * Draws a checkbox on each card, and one that selects every card on the page,
   * over the provider's selection. Attribute `selectable`, reflected.
   */
  @property({ type: Boolean, reflect: true })
  selectable = false;

  /**
   * Names a record's card and checkbox, over its title's text; a blank name
   * counts as none. Compared by identity, so define it once. An element knows
   * no record type, so annotate the parameter. Property only.
   */
  @property({ attribute: false })
  getRowLabel: ((record: never, rowId: string) => string) | undefined;

  /** What a status says, in place of its message. Property only. */
  @property({ attribute: false })
  renderStatus: ((status: DisplayStatus) => Renderable) | undefined;

  private readonly query = new DataViewsValueController(
    this,
    () => this.scope?.provider.store.query.state,
  );
  private readonly result = new DataViewsValueController(
    this,
    () => this.scope?.provider.store.result.state,
  );
  private readonly rows = new RowScopesController(this);
  private status: DisplayStatus | null = null;
  /** The columns as the cards last split them, by the list and the title. */
  private split:
    | {
        readonly columns: DeclaredColumns<never>;
        readonly titleColumn: string;
        readonly title: CardColumn;
        readonly details: readonly CardColumn[];
        readonly fields: readonly string[];
      }
    | undefined;

  /** Until the page has the columns the cards wait, as they do for a root. */
  protected override shouldUpdate(changed: PropertyValues): boolean {
    return (
      super.shouldUpdate(changed) &&
      (this.columns !== undefined || this.hasUpdated)
    );
  }

  /**
   * No template checks a property, so the cards do as they draw, on a server
   * too.
   *
   * @throws Without a label; over columns `createColumns` did not make, or
   * declared for another collection; and with a `titleColumn` that names no
   * column.
   */
  protected override willUpdate(changed: PropertyValues): void {
    super.willUpdate(changed);
    const { columns, scope, titleColumn } = this;
    if (scope === undefined || columns === undefined) {
      return;
    }
    if (this.label.trim() === "") {
      throw new Error(`<${TAG}> requires a label: it is the cards' name`);
    }
    assertColumnsOver(columns, scope.provider.collection, `<${TAG}>`);
    if (
      this.split?.columns === columns &&
      this.split.titleColumn === titleColumn
    ) {
      return;
    }
    const title = columns.find(({ id }) => id === titleColumn);
    if (title === undefined) {
      throw new Error(`<${TAG}> names no column "${titleColumn}" as its title`);
    }
    this.split = {
      columns,
      titleColumn,
      title,
      details: columns.filter((column) => column !== title),
      // Every field the cards show, the title's too.
      fields: columns.map(({ field, id }) => field ?? id),
    };
  }

  protected override render(): TemplateResult | typeof nothing {
    const { scope, split } = this;
    const query = this.query.value;
    const result = this.result.value;
    if (
      scope === undefined ||
      split === undefined ||
      query === undefined ||
      result === undefined
    ) {
      return nothing;
    }
    const scopes = this.rows.read(scope.provider, split.fields);
    const resolved = resolveDisplayStatus(query, result);
    // The status that says the same keeps its identity, and its item.
    this.status =
      resolved !== null &&
      this.status !== null &&
      areDisplayStatusesEqual(this.status, resolved)
        ? this.status
        : resolved;
    const { status } = this;
    const view: CardsView = {
      scope,
      scripted: this.scripted,
      scopes,
      title: split.title,
      details: split.details,
      selectable: this.selectable,
      getRowLabel: this.getRowLabel,
    };
    // The core decides which records stay in view under a status.
    const records = listDisplayEntries({
      rowIds: scopes.ids.get(),
      status,
    }).flatMap((entry) => (entry.kind === "record" ? [entry] : []));
    return html`<section
      class=${componentCssClassName}
      aria-label=${this.label}
      aria-busy=${String(result.pendingRequestId !== null)}
    >
      ${this.selectable ? renderSelectAll(view) : nothing}${
        status === null
          ? nothing
          : renderStatusItem(
              status,
              this.renderStatus === undefined
                ? describeStatus(status, scope.messages, scope.names)
                : this.renderStatus(status),
            )
      }
      <div class="ds cards" role="list">${repeat(
        records,
        ({ id }) => id,
        ({ rowId, index }) => renderCard(view, rowId, index),
      )}</div>
    </section>`;
  }
}

customElements.define(TAG, DataViewsCards);
