import {
  answerBehind,
  createPendingSource,
  type Machine,
  machineCollection,
} from "@canonical/dataviews-core/testing";
import type { Decorator, Meta, StoryObj } from "@storybook/web-components-vite";
import { html, nothing } from "lit";
import { expect, userEvent, waitFor, within } from "storybook/test";
import { createColumns } from "../../../index.js";
import {
  withAppScope,
  withMachineRoot,
} from "../../../storybook/decorators/index.js";
import {
  createRefreshingSource,
  queryDeep,
  type StoryProviderConfig,
  type StoryWords,
  showPrototypeCode,
  useStoryProvider,
  withoutControls,
} from "../../../storybook/index.js";
import {
  createExampleHandlers,
  createRestStorySource,
  readPaginationSummary,
  SERVER_BACKED_FACETS,
} from "../../../storybook/machines/index.js";
import "../DataViewsFilters/index.js";
import "../DataViewsPagination/index.js";
import "../DataViewsTable/index.js";
import "./index.js";
import type { DataViewsChartProps } from "./types.js";

/** The chart's own properties a story sets, and the words its root speaks. */
type StoryArgs = Pick<DataViewsChartProps, "type" | "field" | "label"> &
  StoryWords;

const meta = {
  title: "patterns/DataViews/Renderers/DataChart",
  tags: ["experimental"],
  component: "ds-data-views-chart",
  decorators: [withAppScope],
  args: {
    type: "bar",
    field: "status",
    label: "Machines by status",
  },
  argTypes: {
    type: {
      control: "inline-radio",
      options: ["bar", "range"],
      type: { name: "enum", value: ["bar", "range"], required: true },
    },
    field: { control: "text", type: { name: "string", required: true } },
    label: { control: "text" },
    provider: { control: false },
    renderStatus: { control: false },
    ...withoutControls("labels"),
  },
  parameters: {
    // The endpoint the REST backed stories reach, held by every story, since
    // the docs page draws them all together. Each answer waits a moment, so
    // the pending state is seen before it. The Storybook MSW addon installs
    // the handlers before a story first renders.
    msw: { handlers: createExampleHandlers({ latency: 300 }) },
  },
} satisfies Meta<DataViewsChartProps>;

export default meta;
type Story = StoryObj<StoryArgs>;

/** The table beside the chart. */
const columns = createColumns({
  collection: machineCollection,
  columns: [
    { field: "name", header: "Host" },
    { field: "status", header: "Status" },
    { field: "cores", header: "Cores" },
  ],
});

/** The fields whose facets every story asks the source for. */
const facets = ["status", "cores"] as const;

/** The import of the REST source, as a story's code shows it. */
const REST_IMPORTS = [
  "// The REST source, built as Documentation / Data sources / REST API shows.",
  'import { source } from "./source.js";',
];

/** The chart over a provider bound to the story's own source, in its words. */
const renderOver =
  (config?: StoryProviderConfig): NonNullable<Story["render"]> =>
  (args) =>
    html`<ds-data-views-chart
      type=${args.type ?? nothing}
      field=${args.field}
      label=${args.label ?? nothing}
      .provider=${useStoryProvider({ facets, ...config })}
      .messages=${args.messages}
    ></ds-data-views-chart>`;

/** The chart inside the story's root, in the root's words. */
const renderChart = ({ type, field, label }: StoryArgs) =>
  html`<ds-data-views-chart
    type=${type ?? nothing}
    field=${field}
    label=${label ?? nothing}
  ></ds-data-views-chart>`;

const nameMachine = (machine: Machine): string => machine.name;

/**
 * Status counts: a bar per status, as long as the number of machines holding
 * it, counted by the source over every machine the query matches. The numbers
 * are in the table that follows the drawing.
 */
export const StatusCounts: Story = {
  name: "Status counts",
  parameters: showPrototypeCode(["DataViewsChart"], {
    names: [],
    elements: [],
    facets: ["status"],
    render: `<ds-data-views-chart
  .provider=\${provider}
  type="bar"
  field="status"
  label="Machines by status"
></ds-data-views-chart>`,
  }),
  render: renderOver(),
  play: async ({ canvasElement }) => {
    const canvas = queryDeep(canvasElement);
    await expect(
      await canvas.findByRole("img", {
        name: "Machines by status: a bar chart of how many records hold each value",
      }),
    ).toBeVisible();
  },
};

/**
 * Cores range: the fewest and the most cores any machine the query matches
 * holds, measured by the source, drawn as a band on an axis that starts at
 * the field's declared minimum. Both values are in the table that follows.
 */
export const CoresRange: Story = {
  name: "Cores range",
  args: { type: "range", field: "cores", label: "Cores" },
  parameters: showPrototypeCode(["DataViewsChart"], {
    names: [],
    elements: [],
    facets: ["cores"],
    render: `<ds-data-views-chart
  .provider=\${provider}
  type="range"
  field="cores"
  label="Cores"
></ds-data-views-chart>`,
  }),
  render: renderOver(),
  play: async ({ canvasElement }) => {
    const canvas = queryDeep(canvasElement);
    await expect(
      await canvas.findByRole("img", {
        name: "Cores: a range chart from 2 to 64",
      }),
    ).toBeVisible();
  },
};

/**
 * Counts beside the filters: keeping only the failed machines narrows the
 * table, while the chart keeps every status's count, since a facet lifts its
 * own field's filter. The chart is never drawn from the page of rows on
 * screen.
 */
export const CountsBesideFilters: Story = {
  name: "Counts beside filters",
  decorators: [withMachineRoot({ query: "page=1&size=5", facets })],
  parameters: showPrototypeCode(["DataViewsChart"], {
    elements: [
      "DataViews",
      "DataViewsFilters",
      "DataViewsPagination",
      "DataViewsTable",
    ],
    declarations: `const columns = createColumns({
  collection: machineCollection,
  columns: [
    { field: "name", header: "Host" },
    { field: "status", header: "Status" },
    { field: "cores", header: "Cores" },
  ],
});`,
    query: "page=1&size=5",
    facets,
    render: `<ds-data-views .provider=\${provider}>
  <ds-data-views-filters></ds-data-views-filters>
  <ds-data-views-chart type="bar" field="status" label="Machines by status"></ds-data-views-chart>
  <ds-data-views-table .columns=\${columns} label="Machines"></ds-data-views-table>
  <ds-data-views-pagination .sizes=\${[5, 10]}></ds-data-views-pagination>
</ds-data-views>`,
  }),
  render: (args) =>
    html`<ds-data-views-filters></ds-data-views-filters>${renderChart({
      ...args,
      type: "bar",
      field: "status",
    })}<ds-data-views-table
        label="Machines"
        .columns=${columns}
        .getRowLabel=${nameMachine}
      ></ds-data-views-table
      ><ds-data-views-pagination .sizes=${[5, 10]}></ds-data-views-pagination>`,
  play: async ({ canvasElement }) => {
    const canvas = queryDeep(canvasElement);
    await waitFor(() =>
      expect(readPaginationSummary(canvas)).toHaveTextContent(
        "Showing 1–5 out of 12 machines",
      ),
    );
    await userEvent.click(canvas.getByRole("checkbox", { name: /^failed/ }));
    await waitFor(() =>
      expect(readPaginationSummary(canvas)).toHaveTextContent(
        "Showing 1–3 out of 3 machines",
      ),
    );
    const table = canvas.getByRole("table", {
      name: "Machines by status, as a table",
    });
    await expect(
      within(table).getByRole("rowheader", { name: "running" })
        .nextElementSibling,
    ).toHaveTextContent("6");
  },
};

/**
 * The range beside the filters: keeping only the failed machines narrows the
 * range to the cores those machines hold, since the source measures it over
 * every machine the query matches.
 */
export const RangeBesideFilters: Story = {
  name: "Range beside filters",
  args: { type: "range", field: "cores", label: "Cores" },
  decorators: [withMachineRoot({ facets })],
  parameters: showPrototypeCode(["DataViewsChart"], {
    names: [],
    elements: ["DataViews", "DataViewsFilters"],
    facets,
    render: `<ds-data-views .provider=\${provider}>
  <ds-data-views-filters></ds-data-views-filters>
  <ds-data-views-chart type="range" field="cores" label="Cores"></ds-data-views-chart>
</ds-data-views>`,
  }),
  render: (args) =>
    html`<ds-data-views-filters></ds-data-views-filters>${renderChart({
      ...args,
      type: "range",
      field: "cores",
    })}`,
  play: async ({ canvasElement }) => {
    const canvas = queryDeep(canvasElement);
    await canvas.findByRole("img", {
      name: "Cores: a range chart from 2 to 64",
    });
    await userEvent.click(canvas.getByRole("checkbox", { name: /^failed/ }));
    await waitFor(() =>
      expect(
        canvas.getByRole("img", { name: "Cores: a range chart from 2 to 8" }),
      ).toBeVisible(),
    );
  },
};

/** Loading: the source has not answered, so the chart says so and draws nothing. */
export const Loading: Story = {
  parameters: showPrototypeCode(["DataViewsChart"], {
    names: [],
    elements: [],
    declarations:
      "// Shown while the source has not answered its first request.",
    facets: ["status"],
    render: `<ds-data-views-chart
  .provider=\${provider}
  type="bar"
  field="status"
  label="Machines by status"
></ds-data-views-chart>`,
  }),
  render: renderOver({ source: createPendingSource }),
  play: async ({ canvasElement }) => {
    const canvas = queryDeep(canvasElement);
    await expect(await canvas.findByText("Loading…")).toBeVisible();
  },
};

/**
 * Refreshing: a filter asks the source again, which holds the answer, so the
 * chart says "Loading…" above its last drawing, kept in view and hidden from
 * assistive technology.
 */
export const Refreshing: Story = {
  parameters: showPrototypeCode(["DataViewsChart"], {
    names: [],
    elements: ["DataViews", "DataViewsFilters"],
    declarations: `// Shown while the source has not answered a filter chosen after the first
// answer.`,
    query: "page=1&size=5",
    facets,
    render: `<ds-data-views .provider=\${provider}>
  <ds-data-views-filters></ds-data-views-filters>
  <ds-data-views-chart type="bar" field="status" label="Machines by status"></ds-data-views-chart>
</ds-data-views>`,
  }),
  decorators: [
    withMachineRoot({
      query: "page=1&size=5",
      facets,
      source: createRefreshingSource,
    }),
  ],
  render: (args) =>
    html`<ds-data-views-filters></ds-data-views-filters>${renderChart({
      ...args,
      type: "bar",
      field: "status",
    })}`,
  play: async ({ canvasElement }) => {
    const canvas = queryDeep(canvasElement);
    const chart = within(
      await canvas.findByRole("figure", { name: "Machines by status" }),
    );
    const name = "Machines by status, as a table";
    await chart.findByRole("table", { name });
    await userEvent.click(
      await canvas.findByRole("checkbox", { name: /^failed/ }),
    );
    await expect(await chart.findByText("Loading…")).toBeVisible();
    await expect(chart.queryByRole("table", { name })).toBeNull();
    await expect(
      chart.getByRole("table", { name, hidden: true }),
    ).toBeInTheDocument();
  },
};

/**
 * Draw the story inside a root over the REST endpoint, which computes its
 * facets, starting on `query` when one is given.
 */
const withRestBackedRoot = (query?: string): Decorator =>
  withMachineRoot({
    source: () => createRestStorySource("live"),
    ...(query === undefined ? {} : { query }),
    facets: SERVER_BACKED_FACETS,
  });

/**
 * Counts over REST: the same chart over a REST endpoint reached through
 * TanStack Query. The endpoint counts each status over every machine it
 * matches, and the chart draws what it answers.
 */
export const CountsRestBacked: Story = {
  name: "Counts REST backed",
  parameters: showPrototypeCode(["DataViewsChart"], {
    names: [],
    imports: REST_IMPORTS,
    elements: ["DataViews"],
    provider: "source,",
    query: "page=1&size=5",
    facets: SERVER_BACKED_FACETS,
    render: `<ds-data-views .provider=\${provider}>
  <ds-data-views-chart type="bar" field="status" label="Machines by status"></ds-data-views-chart>
</ds-data-views>`,
  }),
  decorators: [withRestBackedRoot("page=1&size=5")],
  render: (args) => renderChart({ ...args, type: "bar", field: "status" }),
  play: async ({ canvasElement }) => {
    const canvas = queryDeep(canvasElement);
    await answerBehind("rest");
    const table = await canvas.findByRole("table", {
      name: "Machines by status, as a table",
    });
    await expect(
      within(table)
        .getAllByRole("rowheader")
        .map((cell) => cell.textContent),
    ).toEqual(["running", "failed", "pending"]);
  },
};

/**
 * The range over REST: the endpoint measures the cores over every machine it
 * matches, and the chart draws the range it answers.
 */
export const RangeRestBacked: Story = {
  name: "Range REST backed",
  args: { type: "range", field: "cores", label: "Cores" },
  parameters: showPrototypeCode(["DataViewsChart"], {
    names: [],
    imports: REST_IMPORTS,
    elements: ["DataViews"],
    provider: "source,",
    facets: SERVER_BACKED_FACETS,
    render: `<ds-data-views .provider=\${provider}>
  <ds-data-views-chart type="range" field="cores" label="Cores"></ds-data-views-chart>
</ds-data-views>`,
  }),
  decorators: [withRestBackedRoot()],
  render: (args) => renderChart({ ...args, type: "range", field: "cores" }),
  play: async ({ canvasElement }) => {
    const canvas = queryDeep(canvasElement);
    await answerBehind("rest");
    await expect(
      await canvas.findByRole("img", {
        name: "Cores: a range chart from 2 to 64",
      }),
    ).toBeVisible();
  },
};
