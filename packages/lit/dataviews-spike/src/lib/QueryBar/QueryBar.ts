import {
  createQueryBar,
  createQuickFilters,
  type QueryBarConfig,
  type QuickFiltersConfig,
} from "@canonical/dataviews-core/bindings";
import { html, nothing } from "lit";
import { customElement, property } from "lit/decorators.js";
import { repeat } from "lit/directives/repeat.js";
import MachineController from "../controllers/MachineController.js";
import ProviderElement from "../ProviderElement.js";
import renderQueryBar from "../templates/renderQueryBar.js";
import renderQuickFilter from "../templates/renderQuickFilter.js";
import styles from "./styles.css";

/** The query bar, with its quick filters, in one root. */
@customElement("ds-data-views-query-bar")
export default class QueryBar extends ProviderElement {
  static override styles = styles;

  /** Fields to filter by without building a clause. */
  @property({ attribute: false })
  set quickFilters(fields: QuickFiltersConfig["fields"] | undefined) {
    this.quickConfig = { fields: fields ?? [] };
  }
  get quickFilters(): QuickFiltersConfig["fields"] {
    return this.quickConfig.fields;
  }

  @property({ attribute: false })
  set presets(presets: QueryBarConfig["presets"]) {
    this.barConfig = { presets: presets ?? {} };
  }
  get presets(): QueryBarConfig["presets"] {
    return this.barConfig.presets;
  }

  private quickConfig: QuickFiltersConfig = { fields: [] };
  private barConfig: QueryBarConfig = {};

  private readonly bar = new MachineController(
    this,
    (scope, config: QueryBarConfig) => createQueryBar(scope, config),
    {
      scope: () => this.scope,
      config: () => this.barConfig,
      part: () => this.renderRoot.querySelector(".toolbar"),
    },
  );
  private readonly quick = new MachineController(
    this,
    (scope, config: QuickFiltersConfig) => createQuickFilters(scope, config),
    {
      scope: () => this.scope,
      config: () => this.quickConfig,
      part: () => this.renderRoot.querySelector(".quick-filters"),
      leavesControls: true,
    },
  );

  protected override updated(): void {
    super.updated();
    const popover = this.renderRoot.querySelector<HTMLElement>(
      "#suggestions-popover",
    );
    const isOpen = this.bar.state?.suggestions.status !== "closed";
    if (popover !== null && popover.matches(":popover-open") !== isOpen) {
      popover.togglePopover(isOpen);
    }
  }

  override render(): unknown {
    const { hydrated, scope } = this;
    const bar = this.bar.machine;
    const quick = this.quick.machine;
    if (scope === undefined || bar === undefined || quick === undefined) {
      return undefined;
    }
    const { filters } = quick.state.get();
    return renderQueryBar({
      scope,
      bar,
      hydrated,
      quickFilters:
        filters.length === 0
          ? nothing
          : html`<div class="quick-filters">${repeat(
              filters,
              ({ field }) => field,
              (filter) => renderQuickFilter({ scope, quick, hydrated }, filter),
            )}</div>`,
    });
  }
}
