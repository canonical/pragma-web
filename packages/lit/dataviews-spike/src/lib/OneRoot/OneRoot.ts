import { html, type PropertyValues } from "lit";
import { customElement, property } from "lit/decorators.js";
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

  protected override shouldUpdate(changed: PropertyValues): boolean {
    return super.shouldUpdate(changed) && this.filter !== undefined;
  }

  override render(): unknown {
    const { filter, scope } = this;
    return scope === undefined || filter === undefined
      ? undefined
      : html`${renderFilters(scope, filter)}${super.render()}${renderPagination(scope, [25, 50, 100])}`;
  }
}
