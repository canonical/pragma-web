/** The small application of React's getting-started guide, in Lit. */

import {
  createColumns,
  DataViewsController,
  DataViewsResetController,
  DataViewsValueController,
} from "@canonical/dataviews-lit";
import "@canonical/dataviews-lit/DataTableSettingsMenu";
import "@canonical/dataviews-lit/DataViews";
import "@canonical/dataviews-lit/DataViewsPagination";
import "@canonical/dataviews-lit/DataViewsQueryBar";
import "@canonical/dataviews-lit/DataViewsTable";
import { css, html, LitElement, nothing, type PropertyValues } from "lit";
import { customElement, property } from "lit/decorators.js";
import {
  createMachinesProvider,
  type Machine,
  machineCollection,
} from "./machines.js";

// At module scope: a new list on every render would draw the table again.
const columns = createColumns({
  collection: machineCollection,
  columns: [
    { field: "hostname", header: "Host", rowHeader: true, sortable: true },
    {
      field: "status",
      header: "Status",
      // Drawn in the table's shadow root: `part` lets this page style it.
      cell: ({ value, rowId }) =>
        html`<span part=${value === "broken" ? "status broken" : "status"}
            >${value}</span
          ><app-selected-mark .rowId=${rowId}></app-selected-mark>`,
    },
    {
      id: "summary",
      header: "Summary",
      cell: ({ record }) => `${record.hostname}, ${record.cores} cores`,
    },
  ],
});

const nameMachine = (machine: Machine) => machine.hostname;

/** The page: one root over one provider. */
@customElement("app-machines-page")
export class MachinesPage extends LitElement {
  static override readonly styles = css`
    ds-data-views-table::part(broken) {
      color: var(--color-text-negative);
    }
  `;

  @property({ attribute: false }) machines: readonly Machine[] = [];
  private provider = createMachinesProvider([]);

  protected override willUpdate(changed: PropertyValues<this>): void {
    if (changed.has("machines")) {
      this.provider = createMachinesProvider(this.machines);
    }
  }

  protected override render() {
    return html`<ds-data-views .provider=${this.provider}>
      <ds-data-views-query-bar></ds-data-views-query-bar>
      <app-reset></app-reset>
      <app-selected-count></app-selected-count>
      <ds-data-views-table
        id="machines"
        label="Machines"
        selectable
        .columns=${columns}
        .getRowLabel=${nameMachine}
        .settings=${html`<ds-data-table-settings-menu></ds-data-table-settings-menu>`}
      ></ds-data-views-table>
      <ds-data-views-pagination
        label="Machines pagination"
      ></ds-data-views-pagination>
    </ds-data-views>`;
  }
}

/** The application's own part: any depth, no provider property. */
@customElement("app-selected-count")
export class SelectedCount extends LitElement {
  private readonly dataViews = new DataViewsController(this, machineCollection);
  private readonly count = new DataViewsValueController(
    this,
    () => this.dataViews.scope?.store.selection.state,
    { select: ({ ids }) => ids.size },
  );

  protected override shouldUpdate(): boolean {
    return this.dataViews.scope !== undefined;
  }

  protected override render() {
    return html`<p>${this.count.value} selected</p>`;
  }
}

/** What a cell adds to follow the selection: an element of its own. */
@customElement("app-selected-mark")
export class SelectedMark extends LitElement {
  @property({ attribute: false }) rowId = "";
  private readonly dataViews = new DataViewsController(this, machineCollection);
  private readonly selected = new DataViewsValueController(
    this,
    () => this.dataViews.scope?.store.selection.state,
    { select: ({ ids }) => ids.has(this.rowId) },
  );

  protected override shouldUpdate(): boolean {
    return this.dataViews.scope !== undefined;
  }

  protected override render() {
    return this.selected.value === true ? "selected" : nothing;
  }
}

/** The recipe for a reset control: a link before scripts run, then a command. */
@customElement("app-reset")
export class Reset extends LitElement {
  private readonly dataViews = new DataViewsController(this, machineCollection);
  private readonly query = new DataViewsResetController(
    this,
    () => this.dataViews.scope?.store,
    { at: "query" },
  );

  protected override shouldUpdate(): boolean {
    return this.dataViews.scope !== undefined;
  }

  protected override render() {
    const { href, reset, resettable } = this.query;
    const run = (event: MouseEvent) => {
      if (event.metaKey || event.ctrlKey || event.shiftKey) return;
      event.preventDefault();
      reset();
    };
    if (!resettable) return nothing;
    return href === null
      ? html`<button @click=${reset}>Clear</button>`
      : html`<a href=${href} @click=${run}>Clear</a>`;
  }
}
