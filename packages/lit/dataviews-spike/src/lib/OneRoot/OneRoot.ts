import { html } from "lit";
import { customElement, property } from "lit/decorators.js";
import FiltersController from "../controllers/FiltersController.js";
import DataTable from "../DataTable/DataTable.js";
import tableStyles from "../DataTable/styles.css";
import filterStyles from "../DataViewsFilters/styles.css";
import paginationStyles from "../PaginationBar/styles.css";
import renderFilters from "../templates/renderFilters.js";
import renderPagination from "../templates/renderPagination.js";

/** Filter, table and pagination in one shadow root: the other option tried. */
@customElement("ds-data-views-one-root")
export default class OneRoot extends DataTable {
  static override styles = [filterStyles, tableStyles, paginationStyles];

  @property({ attribute: false })
  primary?: readonly string[] | undefined;

  private readonly filters = new FiltersController(
    this,
    () => this.scope,
    () => this.primary,
  );

  override render(): unknown {
    const { hydrated, scope } = this;
    const { machine: filters } = this.filters;
    return scope === undefined || filters === undefined
      ? undefined
      : html`${renderFilters({ scope, filters, hydrated })}${super.render()}${renderPagination(scope, [25, 50, 100])}`;
  }
}
