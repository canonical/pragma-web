import {
  createPendingSource,
  type Machine,
  machineCollection,
} from "@canonical/dataviews-core/testing";
import type { Meta, StoryObj } from "@storybook/web-components-vite";
import { html, nothing } from "lit";
import { expect, userEvent, waitFor, within } from "storybook/test";
import { createColumns } from "../../../index.js";
import {
  withAppScope,
  withMachineRoot,
} from "../../../storybook/decorators/index.js";
import {
  queryDeep,
  type StoryProviderConfig,
  type StoryWords,
  showPrototypeCode,
  useStoryProvider,
} from "../../../storybook/index.js";
import { readPaginationSummary } from "../../../storybook/machines/index.js";
import "../DataViewsFilters/index.js";
import "../DataViewsPagination/index.js";
import "./index.js";
import type { DataViewsChartWithTableProps } from "./types.js";

/** The part's own properties a story sets, and the words its root speaks. */
type StoryArgs = Pick<DataViewsChartWithTableProps, "label"> & StoryWords;

const meta = {
  title: "patterns/DataViews/Renderers/DataChartWithTable",
  tags: ["experimental"],
  component: "ds-data-views-chart-with-table",
  decorators: [withAppScope],
  argTypes: {
    label: { control: "text" },
    provider: { control: false },
    chartProps: { control: false },
    tableProps: { control: false },
    messages: { control: false },
  },
  parameters: {
    docs: {
      description: {
        component:
          "A prototype, experimental: no entry of the package exports `ds-data-views-chart-with-table`, and it may change or be withdrawn. A story imports it from its folder.",
      },
    },
  },
} satisfies Meta<DataViewsChartWithTableProps>;

export default meta;
type Story = StoryObj<StoryArgs>;

/** The table's columns, in every story. */
const columns = createColumns({
  collection: machineCollection,
  columns: [
    { field: "name", header: "Host" },
    { field: "status", header: "Status" },
    { field: "cores", header: "Cores" },
  ],
});

/** What a story chooses of the chart: its type, its field and its caption. */
type ChartProps = NonNullable<DataViewsChartWithTableProps["chartProps"]>;

/** The counts every story but one draws. */
const statusCounts: ChartProps = {
  type: "bar",
  field: "status",
  label: "Machines by status",
};

const machinesByCores: ChartProps = {
  type: "range",
  field: "cores",
  label: "Machines by cores",
};

/** The table every story draws, at one reference. */
const table: DataViewsChartWithTableProps["tableProps"] = {
  columns,
  label: "Machines",
  getRowLabel: (machine: Machine) => machine.name,
};

/** The fields whose facets every story asks the source for. */
const facets = ["status", "cores"] as const;

const facetedSource = `source: createArraySource({
    rows: machines,
    collection: machineCollection,
    searchFields: ["name", "owner"],
  }),
  facets: ["status", "cores"],`;

/** The columns, and the two parts' properties, as every story's code declares them. */
const spellDeclarations = (chart: string): string =>
  `const columns = createColumns({
  collection: machineCollection,
  columns: [
    { field: "name", header: "Host" },
    { field: "status", header: "Status" },
    { field: "cores", header: "Cores" },
  ],
});

// At module scope: new objects on every render would draw both parts again.
const chartProps = ${chart};
const tableProps = { columns, label: "Machines" };`;

const statusCountsCode = `{ type: "bar", field: "status", label: "Machines by status" }`;

/**
 * The chart and its table over a provider bound to the story's own source,
 * in its words.
 */
const renderOver =
  (
    chart: ChartProps,
    config?: StoryProviderConfig,
  ): NonNullable<Story["render"]> =>
  (args) =>
    html`<ds-data-views-chart-with-table
      label=${args.label ?? nothing}
      .provider=${useStoryProvider({ facets, ...config })}
      .messages=${args.messages}
      .chartProps=${chart}
      .tableProps=${table}
    ></ds-data-views-chart-with-table>`;

/**
 * The chart first, with its table a press away: "Chart" and "Table" after
 * the drawing at the inline end, the chosen one pressed. Both read one
 * provider, so choosing asks the source for nothing.
 */
export const Default: Story = {
  parameters: showPrototypeCode(["DataViewsChartWithTable"], {
    elements: [],
    declarations: spellDeclarations(statusCountsCode),
    provider: facetedSource,
    render: `<ds-data-views-chart-with-table
  .provider=\${provider}
  .chartProps=\${chartProps}
  .tableProps=\${tableProps}
></ds-data-views-chart-with-table>`,
  }),
  render: renderOver(statusCounts),
  play: async ({ canvasElement }) => {
    const canvas = queryDeep(canvasElement);
    await expect(
      await canvas.findByRole("figure", { name: "Machines by status" }),
    ).toBeVisible();
    const choice = canvas.getByRole("group", { name: "Show as" });
    await expect(
      within(choice).getByRole("button", { name: "Chart" }),
    ).toHaveAttribute("aria-pressed", "true");
    await userEvent.click(
      within(choice).getByRole("button", { name: "Table" }),
    );
    await expect(
      await canvas.findByRole("table", { name: "Machines" }),
    ).toBeVisible();
    await userEvent.click(
      within(choice).getByRole("button", { name: "Chart" }),
    );
    await expect(
      await canvas.findByRole("figure", { name: "Machines by status" }),
    ).toBeVisible();
  },
};

/** A number field's range in place of the counts, with the same table. */
export const RangeOrTable: Story = {
  name: "Range or table",
  parameters: showPrototypeCode(["DataViewsChartWithTable"], {
    elements: [],
    declarations: spellDeclarations(
      `{ type: "range", field: "cores", label: "Machines by cores" }`,
    ),
    provider: facetedSource,
    render: `<ds-data-views-chart-with-table
  .provider=\${provider}
  .chartProps=\${chartProps}
  .tableProps=\${tableProps}
></ds-data-views-chart-with-table>`,
  }),
  render: renderOver(machinesByCores),
  play: async ({ canvasElement }) => {
    const canvas = queryDeep(canvasElement);
    await expect(
      await canvas.findByRole("img", {
        name: "Machines by cores: a range chart from 2 to 64",
      }),
    ).toBeVisible();
  },
};

/**
 * Beside the filters: keeping only the failed machines narrows the table,
 * while the chart, shown again, still counts every status, since a facet
 * lifts its own field's filter.
 */
export const BesideFilters: Story = {
  name: "Beside filters",
  decorators: [withMachineRoot({ query: "page=1&size=5", facets })],
  parameters: showPrototypeCode(["DataViewsChartWithTable"], {
    elements: ["DataViews", "DataViewsFilters", "DataViewsPagination"],
    declarations: spellDeclarations(statusCountsCode),
    query: "page=1&size=5",
    provider: facetedSource,
    render: `<ds-data-views .provider=\${provider}>
  <ds-data-views-filters></ds-data-views-filters>
  <ds-data-views-chart-with-table
    .chartProps=\${chartProps}
    .tableProps=\${tableProps}
  ></ds-data-views-chart-with-table>
  <ds-data-views-pagination .sizes=\${[5, 10]}></ds-data-views-pagination>
</ds-data-views>`,
  }),
  render: (args) =>
    html`<ds-data-views-filters></ds-data-views-filters
      ><ds-data-views-chart-with-table
        label=${args.label ?? nothing}
        .chartProps=${statusCounts}
        .tableProps=${table}
      ></ds-data-views-chart-with-table
      ><ds-data-views-pagination .sizes=${[5, 10]}></ds-data-views-pagination>`,
  play: async ({ canvasElement }) => {
    const canvas = queryDeep(canvasElement);
    await waitFor(() =>
      expect(readPaginationSummary(canvas)).toHaveTextContent(
        "Showing 1–5 out of 12 machines",
      ),
    );
    await userEvent.click(canvas.getByRole("checkbox", { name: /^failed/ }));
    const choice = canvas.getByRole("group", { name: "Show as" });
    await userEvent.click(
      within(choice).getByRole("button", { name: "Table" }),
    );
    await waitFor(() =>
      expect(readPaginationSummary(canvas)).toHaveTextContent(
        "Showing 1–3 out of 3 machines",
      ),
    );
    await userEvent.click(
      within(choice).getByRole("button", { name: "Chart" }),
    );
    const counts = await canvas.findByRole("table", {
      name: "Machines by status, as a table",
    });
    await expect(
      within(counts).getByRole("rowheader", { name: "running" })
        .nextElementSibling,
    ).toHaveTextContent("6");
  },
};

/** Loading: the source has not answered, so the chart shows the status. */
export const Loading: Story = {
  render: renderOver(statusCounts, { source: createPendingSource }),
  play: async ({ canvasElement }) => {
    const canvas = queryDeep(canvasElement);
    await expect(await canvas.findByText("Loading…")).toBeVisible();
  },
};
