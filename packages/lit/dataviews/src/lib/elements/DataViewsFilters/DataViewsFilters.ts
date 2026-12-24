import { html, nothing, type TemplateResult, unsafeCSS } from "lit";
import { property } from "lit/decorators.js";
import RootedElement from "../../common/elements/RootedElement.js";
import FiltersController from "../../common/filters/FiltersController.js";
import renderFiltersForm from "../../common/filters/renderFiltersForm.js";
import {
  BASE,
  BUTTON,
  FILTERS_FORM,
  LAYERS,
} from "../../common/styles/constants.js";
import hostSheet from "./styles.css?inline";
import type { DataViewsFiltersProps } from "./types.js";

/**
 * The filters: one control per field and operator the source can filter by,
 * a GET form before scripts run, each edit applied after.
 *
 * Outside a root it draws nothing and says so once in the browser's console; on
 * the server it throws.
 *
 * @implements ds:apps.subcomponent.data_views-filters
 *
 * @experimental Pre-release: the whole surface is still settling, and this
 * name may change or move.
 */
export default class DataViewsFilters
  extends RootedElement
  implements DataViewsFiltersProps
{
  static override readonly styles = [
    LAYERS,
    ...BASE,
    BUTTON,
    ...FILTERS_FORM,
    unsafeCSS(hostSheet),
  ];

  @property()
  label: string | undefined;

  @property({ attribute: false })
  primary: readonly string[] | undefined;

  private readonly form = new FiltersController(this, {
    scope: () => this.scope,
    primary: () => this.primary,
    form: () => this.innerRoot,
    isScripted: () => this.scripted,
  });

  /**
   * @throws Where `primary` names a field the collection lacks.
   */
  protected override render(): TemplateResult | typeof nothing {
    const { scope } = this;
    const { machine, state } = this.form;
    if (scope === undefined || machine === undefined || state === undefined) {
      return nothing;
    }
    const { messages } = scope;
    return html`${renderFiltersForm({
      filters: machine,
      state,
      label: this.label ?? messages.filters,
      messages,
      id: "filters",
      scripted: this.scripted,
    })}`;
  }
}

customElements.define("ds-data-views-filters", DataViewsFilters);
