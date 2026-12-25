<script lang="ts" module>
  import { createPendingSource } from "@canonical/dataviews-core/testing";
  import { defineMeta } from "@storybook/svelte-vite";
  import { expect, userEvent, waitFor, within } from "storybook/test";
  import type { Component, ComponentProps } from "svelte";
  import { withAppScope } from "../../../storybook/decorators.js";
  import dropControls from "../../../storybook/dropControls.js";
  import MachineChartWithTable from "../../../storybook/renderers/MachineChartWithTable.svelte";
  import showPrototypeCode from "../../../storybook/renderers/showPrototypeCode.js";
  import readPaginationSummary from "../../../storybook/sources/readPaginationSummary.js";
  import type { StoryWords } from "../../../storybook/types.js";
  import DataViewsChartWithTable from "./DataViewsChartWithTable.svelte";

  /**
   * A chart and the table of its records behind one switch: the chart first,
   * the table a press away. A prototype: no entry of the package exports it,
   * and its shape may change or it may be withdrawn.
   */
  const { Story } = defineMeta({
    title: "patterns/DataViews/Renderers/DataChartWithTable",
    tags: ["experimental"],
    // Each story supplies its own provider, chart and table, so no prop is
    // left for a control to edit.
    component: DataViewsChartWithTable as unknown as Component<StoryWords>,
    decorators: [withAppScope],
    argTypes: dropControls("provider", "chartProps", "tableProps", "messages"),
  });

  type Play = NonNullable<ComponentProps<typeof Story>["play"]>;

  const columns = `export const columns = createColumns({
  collection: machineCollection,
  columns: [
    { field: "name", header: "Host" },
    { field: "status", header: "Status" },
    { field: "cores", header: "Cores" },
  ],
});`;

  const playDefault: Play = async ({ canvas }) => {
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
  };

  const playRangeOrTable: Play = async ({ canvas }) => {
    await expect(
      await canvas.findByRole("img", {
        name: "Machines by cores: a range chart from 2 to 64",
      }),
    ).toBeVisible();
  };

  const playBesideFilters: Play = async ({ canvas }) => {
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
  };

  const playLoading: Play = async ({ canvas }) => {
    await expect(await canvas.findByText("Loading…")).toBeVisible();
  };
</script>

<!-- The chart first, with its table a press away: "Chart" and "Table" after the drawing at the inline end, the chosen one pressed. Both read one provider, so choosing asks the source for nothing. -->
<Story name="Default" play={playDefault} parameters={showPrototypeCode(["DataViewsChartWithTable"], { parts: [], columns, facets: ["status", "cores"], markup: `<DataViewsChartWithTable
  {provider}
  chartProps={{ type: "bar", field: "status", label: "Machines by status" }}
  tableProps={{ columns, label: "Machines" }}
/>` })}>
  {#snippet template(args)}<MachineChartWithTable {...args} />{/snippet}
</Story>

<!-- A number field's range in place of the counts, with the same table. -->
<Story name="Range or table" exportName="RangeOrTable" play={playRangeOrTable} parameters={showPrototypeCode(["DataViewsChartWithTable"], { parts: [], columns, facets: ["status", "cores"], markup: `<DataViewsChartWithTable
  {provider}
  chartProps={{ type: "range", field: "cores", label: "Machines by cores" }}
  tableProps={{ columns, label: "Machines" }}
/>` })}>
  {#snippet template(args)}<MachineChartWithTable {...args} chart={{ type: "range", field: "cores", label: "Machines by cores" }} />{/snippet}
</Story>

<!-- Keeping only the failed machines narrows the table, while the chart, shown again, still counts every status, since a facet lifts its own field's filter. -->
<Story name="Beside filters" exportName="BesideFilters" play={playBesideFilters} parameters={showPrototypeCode(["DataViewsChartWithTable"], { parts: ["DataViews"], columns, query: "page=1&size=5", facets: ["status", "cores"], markup: `<DataViews {provider}>
  <DataViewsFilters />
  <DataViewsChartWithTable
    chartProps={{ type: "bar", field: "status", label: "Machines by status" }}
    tableProps={{ columns, label: "Machines" }}
  />
  <DataViewsPagination sizes={[5, 10]} />
</DataViews>` })}>
  {#snippet template(args)}<MachineChartWithTable {...args} rooted options={{ query: "page=1&size=5" }} />{/snippet}
</Story>

<!-- The source has not answered, so the chart shows the status. -->
<Story name="Loading" play={playLoading} parameters={showPrototypeCode(["DataViewsChartWithTable"], { parts: [], columns, facets: ["status", "cores"], source: "machinesApi", declarations: "\n// Shown while the source has not answered its first request.", markup: `<DataViewsChartWithTable
  {provider}
  chartProps={{ type: "bar", field: "status", label: "Machines by status" }}
  tableProps={{ columns, label: "Machines" }}
/>` })}>
  {#snippet template(args)}<MachineChartWithTable {...args} options={{ source: createPendingSource }} />{/snippet}
</Story>
