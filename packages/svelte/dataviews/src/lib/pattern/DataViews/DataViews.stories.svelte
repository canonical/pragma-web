<script lang="ts" module>
  import { machineCollection } from "@canonical/dataviews-core/testing";
  import { defineMeta } from "@storybook/svelte-vite";
  import { expect, waitFor, within } from "storybook/test";
  import type { Component, ComponentProps } from "svelte";
  import { withAppScope } from "../../../storybook/decorators.js";
  import MachineCount from "../../../storybook/MachineCount.svelte";
  import MachineRoot from "../../../storybook/MachineRoot.svelte";
  import showConsumerCode from "../../../storybook/showConsumerCode.js";
  import type { StoryWords } from "../../../storybook/types.js";
  import { createColumns } from "../../columns/index.js";
  import { DataViewsPagination } from "../DataViewsPagination/index.js";
  import { DataViewsTable } from "../DataViewsTable/index.js";
  import DataViews from "./DataViews.svelte";

  /**
   * DataViews presents one collection of records with search, filters,
   * sorting, pagination and saved views around a renderer, such as a table.
   * Every part reads and edits the same view. The root puts the provider in
   * their reach, and says their outcomes through one polite live region.
   */
  const { Story } = defineMeta({
    title: "patterns/DataViews",
    tags: ["experimental"],
    // Each story builds the provider it gives: the words are its only args.
    component: DataViews as unknown as Component<StoryWords>,
    decorators: [withAppScope],
  });

  type Play = NonNullable<ComponentProps<typeof Story>["play"]>;

  const columns = createColumns({
    collection: machineCollection,
    columns: [{ field: "name" }, { field: "status" }, { field: "cores" }],
  });

  const columnsCode = `export const columns = createColumns({
  collection: machineCollection,
  columns: [
    { field: "name" },
    { field: "status" },
    { field: "cores" },
  ],
});`;

  const machineCountCode = `<!-- MachineCount.svelte -->
<script lang="ts">
  import { getDataViews, useDataViewsValue } from "@canonical/dataviews-svelte";
  import { machineCollection } from "./machines.js";

  const dv = getDataViews(machineCollection);
  // Told only when the number of rows moves, not at each new result.
  const shown = useDataViewsValue(() => dv.store.result.state, {
    select: (result) => result.rows.entries.length,
  });
<\/script>

<p>{shown.current} machines on this page</p>`;

  const playDefault: Play = async ({ canvas }) => {
    const table = await canvas.findByRole("table", { name: "Machines" });
    await waitFor(() =>
      expect(within(table).getAllByRole("row")).toHaveLength(6),
    );
    await expect(
      canvas.getByRole("navigation", { name: "Machines pagination" }),
    ).toBeInTheDocument();
  };

  const playOwnChild: Play = async ({ canvas }) => {
    const table = await canvas.findByRole("table", { name: "Machines" });
    await waitFor(() =>
      expect(
        within(table)
          .getAllByRole("row")
          .filter((row) => within(row).queryAllByRole("cell").length > 0),
      ).toHaveLength(5),
    );
    await expect(
      canvas.getByText("5 machines on this page"),
    ).toBeInTheDocument();
  };
</script>

<!-- The root around a table and its pagination: both read the same provider, and neither is handed it. -->
<Story name="Default" play={playDefault} parameters={showConsumerCode({ parts: ["DataViews"], columns: columnsCode, query: "page=1&size=5", markup: `<DataViews {provider}>\n  <DataViewsTable {columns} label="Machines" />\n  <DataViewsPagination label="Machines pagination" />\n</DataViews>` })}>
  {#snippet template(args)}<MachineRoot {...args} options={{ query: "page=1&size=5" }}><DataViewsTable {columns} label="Machines" /><DataViewsPagination label="Machines pagination" /></MachineRoot>{/snippet}
</Story>

<!-- A child of the application's own reads the root with `getDataViews`, and follows one value with `useDataViewsValue`. -->
<Story name="Own child" exportName="OwnChild" play={playOwnChild} parameters={showConsumerCode({ parts: ["DataViews"], columns: columnsCode, query: "page=1&size=5", imports: 'import MachineCount from "./MachineCount.svelte";', files: machineCountCode, markup: `<DataViews {provider}>\n  <MachineCount />\n  <DataViewsTable {columns} label="Machines" />\n</DataViews>` })}>
  {#snippet template(args)}<MachineRoot {...args} options={{ query: "page=1&size=5" }}><MachineCount /><DataViewsTable {columns} label="Machines" /></MachineRoot>{/snippet}
</Story>
