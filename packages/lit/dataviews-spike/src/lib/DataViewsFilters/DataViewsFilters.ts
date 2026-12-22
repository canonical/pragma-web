import type { PropertyValues } from "lit";
import { customElement, property } from "lit/decorators.js";
import FilterInputsController from "../controllers/FilterInputsController.js";
import ProviderElement from "../ProviderElement.js";
import renderFilters from "../templates/renderFilters.js";
import type { ChoiceFilter } from "../types.js";
import styles from "./styles.css";

/** One closed-set filter, in a root of its own. */
@customElement("ds-data-views-filters")
export default class DataViewsFilters extends ProviderElement {
  static override styles = styles;

  @property({ attribute: false })
  filter?: ChoiceFilter;

  private readonly inputs = new FilterInputsController(this);

  protected override shouldUpdate(changed: PropertyValues): boolean {
    return super.shouldUpdate(changed) && this.filter !== undefined;
  }

  override render(): unknown {
    const provider = this.source;
    return provider === undefined || this.filter === undefined
      ? undefined
      : renderFilters({
          provider,
          state: provider.state.get(),
          inputs: this.root?.inputs ?? this.inputs.read(provider),
          filter: this.filter,
          messages: this.messages,
        });
  }
}
