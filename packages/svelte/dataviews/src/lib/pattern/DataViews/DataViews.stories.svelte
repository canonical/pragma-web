<script lang="ts" module>
  import { machineCollection } from "@canonical/dataviews-core/testing";
  import { defineMeta } from "@storybook/svelte-vite";
  import { expect, waitFor, within } from "storybook/test";
  import type { Component, ComponentProps } from "svelte";
  import { withAppScope } from "../../../storybook/decorators.js";
  import dropControls from "../../../storybook/dropControls.js";
  import MachineCount from "../../../storybook/MachineCount.svelte";
  import MachineRoot from "../../../storybook/MachineRoot.svelte";
  import machineCountCode from "../../../storybook/machineCountCode.js";
  import showConsumerCode from "../../../storybook/showConsumerCode.js";
  import type { StoryWords } from "../../../storybook/types.js";
  import { createColumns } from "../../columns/index.js";
  import { DataViewsPagination } from "../DataViewsPagination/index.js";
  import { DataViewsTable } from "../DataViewsTable/index.js";
  import DataViews from "./DataViews.svelte";

  const { Story } = defineMeta({
    title: "patterns/DataViews",
    tags: ["experimental"],
    // Each story builds the provider it gives: the words are its only args.
    component: DataViews as unknown as Component<StoryWords>,
    decorators: [withAppScope],
    argTypes: dropControls("provider", "messages", "labels"),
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

<!-- The root on its own: one provider put in the reach of the parts inside it, here a table and its pagination. Neither takes a provider; both read the root. -->
<Story name="Default" play={playDefault} parameters={showConsumerCode({ parts: ["DataViews"], columns: columnsCode, query: "page=1&size=5", markup: `<DataViews {provider}>\n  <DataViewsTable {columns} label="Machines" />\n  <DataViewsPagination label="Machines pagination" />\n</DataViews>` })}>
  {#snippet template(args)}<MachineRoot {...args} options={{ query: "page=1&size=5" }}><DataViewsTable {columns} label="Machines" /><DataViewsPagination label="Machines pagination" /></MachineRoot>{/snippet}
</Story>

<!-- The application's own child: any component inside the root reads it through `getDataViews`, and follows one value with `useDataViewsValue`, here to count the rows on the page beside the table that shows them. -->
<Story name="Own child" exportName="OwnChild" play={playOwnChild} parameters={showConsumerCode({ parts: ["DataViews"], columns: columnsCode, query: "page=1&size=5", imports: 'import MachineCount from "./MachineCount.svelte";', files: machineCountCode, markup: `<DataViews {provider}>\n  <MachineCount />\n  <DataViewsTable {columns} label="Machines" />\n</DataViews>` })}>
  {#snippet template(args)}<MachineRoot {...args} options={{ query: "page=1&size=5" }}><MachineCount /><DataViewsTable {columns} label="Machines" /></MachineRoot>{/snippet}
</Story>
