import { html, type PropertyValues } from "lit";
import { customElement, property } from "lit/decorators.js";
import FilterInputsController from "../controllers/FilterInputsController.js";
import DataTable from "../DataTable/DataTable.js";
import tableStyles from "../DataTable/styles.css";
import filterStyles from "../DataViewsFilters/styles.css";
import paginationStyles from "../PaginationBar/styles.css";
import renderFilters from "../templates/renderFilters.js";
import renderPagination from "../templates/renderPagination.js";
import type { ChoiceFilter } from "../types.js";

/** Filter, table and pagination in one shadow root: the other option tried. */
@customElement("ds-data-views-one-root")
export default class OneRoot extends DataTable {
  static override styles = [filterStyles, tableStyles, paginationStyles];

  @property({ attribute: false })
  filter?: ChoiceFilter;

  private readonly records = new FilterInputsController(this);

  protected override shouldUpdate(changed: PropertyValues): boolean {
    return super.shouldUpdate(changed) && this.filter !== undefined;
  }

  override render(): unknown {
    const provider = this.source;
    if (provider === undefined || this.filter === undefined) {
      return undefined;
    }
    const state = provider.state.get();
    const { messages } = this;
    return html`${renderFilters({
      provider,
      state,
      inputs: this.root?.inputs ?? this.records.read(provider),
      filter: this.filter,
      messages,
    })}${super.render()}${renderPagination({ provider, state, sizes: [25, 50, 100], messages })}`;
  }
}
