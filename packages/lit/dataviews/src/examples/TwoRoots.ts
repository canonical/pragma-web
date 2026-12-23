/**
 * Two roots over two providers, one inside the other, and a table and a
 * pagination over a provider of their own. Each part reads the nearest root.
 */
import type {
  DataViewsLabels,
  DataViewsMessages,
} from "@canonical/dataviews-core";
import { createColumns } from "@canonical/dataviews-lit";
import "@canonical/dataviews-lit/DataViews";
import "@canonical/dataviews-lit/DataViewsPagination";
import "@canonical/dataviews-lit/DataViewsSearch";
import "@canonical/dataviews-lit/DataViewsTable";
import { virtualizeRows } from "@canonical/dataviews-lit/virtualization";
import { html, LitElement } from "lit";
import { customElement, property } from "lit/decorators.js";
import { type createMachinesProvider, machineCollection } from "./machines.js";

type Provider = ReturnType<typeof createMachinesProvider>;

const columns = createColumns({
  collection: machineCollection,
  columns: [{ field: "hostname", rowHeader: true }],
});
const virtualization = virtualizeRows({ estimatedRowHeight: 32 });
const messages: Partial<DataViewsMessages> = { search: "Chercher" };
// Annotated with the collection's fields, since no element checks them.
const labels: DataViewsLabels<(typeof machineCollection)["schema"]["fields"]> =
  { fields: { hostname: "Hôte" } };

@customElement("app-two-roots")
export class TwoRoots extends LitElement {
  @property({ attribute: false }) outer: Provider | undefined;
  @property({ attribute: false }) inner: Provider | undefined;

  protected override render() {
    return html`<ds-data-views
        .provider=${this.outer}
        .messages=${messages}
        .labels=${labels}
      >
        <ds-data-views-search></ds-data-views-search>
        <ds-data-views .provider=${this.inner}>
          <ds-data-views-search></ds-data-views-search>
        </ds-data-views>
      </ds-data-views>
      <ds-data-views-table
        label="Machines"
        .provider=${this.inner}
        .columns=${this.inner && columns}
        .messages=${messages}
        .virtualization=${virtualization}
      ></ds-data-views-table>
      <ds-data-views-pagination
        .provider=${this.inner}
        .sizes=${[10, 20]}
      ></ds-data-views-pagination>`;
  }
}
