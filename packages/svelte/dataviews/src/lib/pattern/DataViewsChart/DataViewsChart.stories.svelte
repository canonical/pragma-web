<script lang="ts" module>
  import {
    answerBehind,
    createPendingSource,
  } from "@canonical/dataviews-core/testing";
  import { defineMeta } from "@storybook/svelte-vite";
  import { expect, userEvent, waitFor, within } from "storybook/test";
  import type { Component, ComponentProps } from "svelte";
  import { withAppScope } from "../../../storybook/decorators.js";
  import dropControls from "../../../storybook/dropControls.js";
  import createRefreshingSource from "../../../storybook/renderers/createRefreshingSource.js";
  import MachineChart from "../../../storybook/renderers/MachineChart.svelte";
  import showPrototypeCode from "../../../storybook/renderers/showPrototypeCode.js";
  import createExampleHandlers from "../../../storybook/sources/createExampleHandlers.js";
  import createRestStorySource from "../../../storybook/sources/createRestStorySource.js";
  import readPaginationSummary from "../../../storybook/sources/readPaginationSummary.js";
  import type { StoryWords } from "../../../storybook/types.js";
  import DataViewsChart from "./DataViewsChart.svelte";
  import type { DataViewsChartType } from "./types.js";

  /** The chart's own props, less the provider a story supplies. */
  type StoryArgs = StoryWords & {
    type: DataViewsChartType;
    field: string;
    label?: string;
  };

  /**
   * The chart draws one field's facet: its values as bars, or a number
   * field's range as a band, with the same numbers in a table. A prototype:
   * no entry of the package exports it, and its shape may change or it may
   * be withdrawn.
   */
  const { Story } = defineMeta({
    title: "patterns/DataViews/Renderers/DataChart",
    tags: ["experimental"],
    // Each story supplies its own provider, so the args are the props a
    // control can edit.
    component: DataViewsChart as unknown as Component<StoryArgs>,
    decorators: [withAppScope],
    args: { type: "bar", field: "status", label: "Machines by status" },
    argTypes: {
      type: { control: "inline-radio", options: ["bar", "range"] },
      ...dropControls("provider", "status"),
    },
    // The endpoint the REST backed stories reach, held by every story, since
    // the docs page draws them all together. Each answer waits a moment, so
    // the pending state is seen before it. The Storybook MSW addon installs
    // the handlers before a story is first drawn.
    parameters: { msw: { handlers: createExampleHandlers({ latency: 300 }) } },
  });

  type Play = NonNullable<ComponentProps<typeof Story>["play"]>;

  /** The columns a sample declares, which only a table beside the chart reads. */
  const columns = `export const columns = createColumns({
  collection: machineCollection,
  columns: [
    { field: "name", header: "Host" },
    { field: "status", header: "Status" },
    { field: "cores", header: "Cores" },
  ],
});`;

  const playStatusCounts: Play = async ({ canvas }) => {
    await expect(
      await canvas.findByRole("img", {
        name: "Machines by status: a bar chart of how many records hold each value",
      }),
    ).toBeVisible();
  };

  const playCoresRange: Play = async ({ canvas }) => {
    await expect(
      await canvas.findByRole("img", {
        name: "Cores: a range chart from 2 to 64",
      }),
    ).toBeVisible();
  };

  /** Build a source over the REST endpoint, which computes the facets itself. */
  const createRestBackedSource = () => createRestStorySource("live");

  const playCountsBesideFilters: Play = async ({ canvas }) => {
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
  };

  const playRangeBesideFilters: Play = async ({ canvas }) => {
    await canvas.findByRole("img", {
      name: "Cores: a range chart from 2 to 64",
    });
    await userEvent.click(canvas.getByRole("checkbox", { name: /^failed/ }));
    await waitFor(() =>
      expect(
        canvas.getByRole("img", { name: "Cores: a range chart from 2 to 8" }),
      ).toBeVisible(),
    );
  };

  const playCountsRestBacked: Play = async ({ canvas }) => {
    await answerBehind("rest");
    const table = await canvas.findByRole("table", {
      name: "Machines by status, as a table",
    });
    await expect(
      within(table)
        .getAllByRole("rowheader")
        .map((cell) => cell.textContent),
    ).toEqual(["running", "failed", "pending"]);
  };

  const playRangeRestBacked: Play = async (context) => {
    await answerBehind("rest");
    await playCoresRange(context);
  };

  const playLoading: Play = async ({ canvas }) => {
    await expect(await canvas.findByText("Loading…")).toBeVisible();
  };

  const playRefreshing: Play = async ({ canvas }) => {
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
  };
</script>

<!-- A bar for each status, as long as the number of machines that hold it, counted by the source over every machine the query matches. The numbers are in the table that follows the drawing. -->
<Story name="Status counts" exportName="StatusCounts" play={playStatusCounts} parameters={showPrototypeCode(["DataViewsChart"], { parts: [], facets: ["status"], markup: `<DataViewsChart {provider} type="bar" field="status" label="Machines by status" />` })}>
  {#snippet template(args)}<MachineChart {...args} />{/snippet}
</Story>

<!-- The fewest and the most cores any machine the query matches holds, measured by the source, as a band on an axis that starts at the field's declared minimum. Both values are in the table that follows. -->
<Story name="Cores range" exportName="CoresRange" args={{ type: "range", field: "cores", label: "Cores" }} play={playCoresRange} parameters={showPrototypeCode(["DataViewsChart"], { parts: [], facets: ["cores"], markup: `<DataViewsChart {provider} type="range" field="cores" label="Cores" />` })}>
  {#snippet template(args)}<MachineChart {...args} />{/snippet}
</Story>

<!-- Keeping only the failed machines narrows the table, while the chart keeps every status's count, since a facet lifts its own field's filter. The chart is never drawn from the page of rows on screen. -->
<Story name="Counts beside filters" exportName="CountsBesideFilters" play={playCountsBesideFilters} parameters={showPrototypeCode(["DataViewsChart"], { parts: ["DataViews"], columns, query: "page=1&size=5", facets: ["status", "cores"], markup: `<DataViews {provider}>
  <DataViewsFilters />
  <DataViewsChart type="bar" field="status" label="Machines by status" />
  <DataViewsTable {columns} label="Machines" />
  <DataViewsPagination sizes={[5, 10]} />
</DataViews>` })}>
  {#snippet template({ type, field, label })}<MachineChart {type} {field} {label} beside="filters and table" options={{ query: "page=1&size=5" }} />{/snippet}
</Story>

<!-- Keeping only the failed machines narrows the range to the cores those machines hold, since the source measures it over every machine the query matches. -->
<Story name="Range beside filters" exportName="RangeBesideFilters" args={{ type: "range", field: "cores", label: "Cores" }} play={playRangeBesideFilters} parameters={showPrototypeCode(["DataViewsChart"], { parts: ["DataViews"], facets: ["status", "cores"], markup: `<DataViews {provider}>
  <DataViewsFilters />
  <DataViewsChart type="range" field="cores" label="Cores" />
</DataViews>` })}>
  {#snippet template({ type, field, label })}<MachineChart {type} {field} {label} beside="filters" />{/snippet}
</Story>

<!-- The source has not answered, so the chart says so and draws nothing. -->
<Story name="Loading" play={playLoading} parameters={showPrototypeCode(["DataViewsChart"], { parts: [], facets: ["status"], source: "machinesApi", declarations: "\n// Shown while the source has not answered its first request.", markup: `<DataViewsChart {provider} type="bar" field="status" label="Machines by status" />` })}>
  {#snippet template(args)}<MachineChart {...args} options={{ source: createPendingSource }} />{/snippet}
</Story>

<!-- A filter asks the source again, which holds the answer, so the chart says that it is loading above its last drawing, kept in view and hidden from assistive technology. -->
<Story name="Refreshing" play={playRefreshing} parameters={showPrototypeCode(["DataViewsChart"], { parts: ["DataViews"], query: "page=1&size=5", facets: ["status", "cores"], source: "machinesApi", declarations: "\n// Shown while the source has not answered a filter chosen after its first\n// answer.", markup: `<DataViews {provider}>
  <DataViewsFilters />
  <DataViewsChart type="bar" field="status" label="Machines by status" />
</DataViews>` })}>
  {#snippet template({ type, field, label })}<MachineChart {type} {field} {label} beside="filters" options={{ query: "page=1&size=5", source: createRefreshingSource }} />{/snippet}
</Story>

<!-- The same chart over a REST endpoint reached through TanStack Query. The endpoint counts each status over every machine it matches, and the chart draws what it answers. -->
<Story name="Counts REST backed" exportName="CountsRestBacked" play={playCountsRestBacked} parameters={showPrototypeCode(["DataViewsChart"], { parts: ["DataViews"], imports: '// The REST source, built as Documentation / Data sources / REST API shows.\nimport { source } from "./source.js";', source: "source", query: "page=1&size=5", facets: ["status", "cores"], markup: `<DataViews {provider}>
  <DataViewsChart type="bar" field="status" label="Machines by status" />
</DataViews>` })}>
  {#snippet template({ type, field, label })}<MachineChart {type} {field} {label} beside="nothing" options={{ source: createRestBackedSource, query: "page=1&size=5" }} />{/snippet}
</Story>

<!-- The endpoint measures the cores over every machine it matches, and the chart draws the range it answers. -->
<Story name="Range REST backed" exportName="RangeRestBacked" args={{ type: "range", field: "cores", label: "Cores" }} play={playRangeRestBacked} parameters={showPrototypeCode(["DataViewsChart"], { parts: ["DataViews"], imports: '// The REST source, built as Documentation / Data sources / REST API shows.\nimport { source } from "./source.js";', source: "source", facets: ["status", "cores"], markup: `<DataViews {provider}>
  <DataViewsChart type="range" field="cores" label="Cores" />
</DataViews>` })}>
  {#snippet template({ type, field, label })}<MachineChart {type} {field} {label} beside="nothing" options={{ source: createRestBackedSource }} />{/snippet}
</Story>
