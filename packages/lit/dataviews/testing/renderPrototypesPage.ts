import { html, type TemplateResult } from "lit";
import "../src/lib/elements/DataViews/index.js";
import "../src/lib/elements/DataViewsCards/index.js";
import "../src/lib/elements/DataViewsChart/index.js";
import "../src/lib/elements/DataViewsChartWithTable/index.js";
import "../src/lib/elements/DataViewsTable/index.js";
import "../src/lib/elements/RendererSwitch/index.js";
import { createColumns } from "../src/index.js";
import type { MachineProvider } from "../src/storybook/types.js";

/** The page of the prototypes: the provider every part of it reads. */
export type PrototypesSetup = {
  /**
   * A provider over the machines, five to a page, that asks its source for
   * the statuses' counts and the cores' range.
   */
  readonly provider: MachineProvider;
};

/**
 * One list for each provider: the parts take no list but `createColumns`',
 * over the provider's own collection, as the realm that draws holds it.
 */
const declared = new WeakMap<object, ReturnType<typeof declare>>();

const declare = ({ collection }: MachineProvider) =>
  createColumns({
    collection,
    columns: [
      { field: "name", header: "Host", rowHeader: true },
      {
        field: "status",
        cell: ({ value }) => html`<b>${value.toUpperCase()}</b>`,
      },
      { field: "cores" },
    ],
  });

/**
 * Draw a page of the prototype renderers, as a server and a browser both
 * draw it, all over one provider: a table and cards behind a switch inside a
 * root, then cards, a bar chart, a range chart and a chart with its table,
 * each over the provider itself.
 *
 * @param setup - The provider.
 * @returns The page.
 */
export default function renderPrototypesPage({
  provider,
}: PrototypesSetup): TemplateResult {
  const columns = declared.get(provider) ?? declare(provider);
  declared.set(provider, columns);
  return html`<ds-data-views .provider=${provider}
      ><ds-renderer-switch
        label="Show machines as"
        .renderers=${[
          {
            id: "table",
            label: "Table",
            content: html`<ds-data-views-table
              label="Machines"
              selectable
              .columns=${columns}
            ></ds-data-views-table>`,
          },
          {
            id: "cards",
            label: "Cards",
            content: html`<ds-data-views-cards
              label="Machines"
              title-column="name"
              selectable
              .columns=${columns}
            ></ds-data-views-cards>`,
          },
        ]}
      ></ds-renderer-switch
    ></ds-data-views
    ><ds-data-views-cards
      label="Machine cards"
      title-column="name"
      selectable
      .provider=${provider}
      .columns=${columns}
    ></ds-data-views-cards
    ><ds-data-views-chart
      type="bar"
      field="status"
      label="Machines by status"
      .provider=${provider}
    ></ds-data-views-chart
    ><ds-data-views-chart
      type="range"
      field="cores"
      .provider=${provider}
    ></ds-data-views-chart
    ><ds-data-views-chart-with-table
      .provider=${provider}
      .chartProps=${{ type: "bar", field: "status", label: "Status counts" }}
      .tableProps=${{ columns, label: "Counted machines" }}
    ></ds-data-views-chart-with-table>`;
}
