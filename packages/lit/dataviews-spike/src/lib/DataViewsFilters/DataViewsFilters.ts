import { customElement, property } from "lit/decorators.js";
import FiltersController from "../controllers/FiltersController.js";
import ProviderElement from "../ProviderElement.js";
import renderFilters from "../templates/renderFilters.js";
import styles from "./styles.css";

/** The filters form, in a root of its own. */
@customElement("ds-data-views-filters")
export default class DataViewsFilters extends ProviderElement {
  static override styles = styles;

  /** The fields that always show; the rest stand under "More filters". */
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
      : renderFilters({ scope, filters, hydrated });
  }
}
