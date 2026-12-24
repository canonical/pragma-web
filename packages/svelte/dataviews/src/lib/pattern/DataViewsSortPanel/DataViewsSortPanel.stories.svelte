<script lang="ts" module>
  import { machineCollection } from "@canonical/dataviews-core/testing";
  import { defineMeta } from "@storybook/svelte-vite";
  import { expect, userEvent, waitFor, within } from "storybook/test";
  import type { ComponentProps } from "svelte";
  import { withAppScope } from "../../../storybook/decorators.js";
  import MachineRoot from "../../../storybook/MachineRoot.svelte";
  import showConsumerCode from "../../../storybook/showConsumerCode.js";
  import type { MachineProvider } from "../../../storybook/types.js";
  import { createColumns } from "../../columns/index.js";
  import { DataViewsTable } from "../DataViewsTable/index.js";
  import DataViewsSortPanel from "./DataViewsSortPanel.svelte";

  /**
   * The collection's ordering as a list: each of the reader's terms in
   * precedence order, moved up, moved down or removed. It reads the enclosing
   * root.
   */
  const { Story } = defineMeta({
    title: "patterns/DataViews/Controls/SortPanel",
    tags: ["experimental"],
    component: DataViewsSortPanel,
    decorators: [withAppScope],
  });

  type Play = NonNullable<ComponentProps<typeof Story>["play"]>;

  const columns = createColumns({
    collection: machineCollection,
    columns: [
      { field: "name", header: "Host", sortable: true },
      { field: "status", header: "Status", sortable: true },
      { field: "cores", header: "Cores", sortable: true },
      { field: "owner", header: "Owner" },
    ],
  });

  const columnsCode = `export const columns = createColumns({
  collection: machineCollection,
  columns: [
    { field: "name", header: "Host", sortable: true },
    { field: "status", header: "Status", sortable: true },
    { field: "cores", header: "Cores", sortable: true },
    { field: "owner", header: "Owner" },
  ],
});`;

  /** Sort the story's provider by status, cores and host before it is drawn. */
  const sortByThree = (provider: MachineProvider): void => {
    provider.store.query.setSort([
      { field: "status", direction: "asc" },
      { field: "cores", direction: "desc" },
      { field: "name", direction: "asc" },
    ]);
  };

  const playDefault: Play = async ({ canvas }) => {
    const panel = canvas.getByRole("region", { name: "Sort" });
    const hostTerm = within(panel)
      .getAllByRole("listitem")
      .find((item) => item.textContent?.startsWith("Host"));
    if (hostTerm === undefined) {
      throw new Error("no Host term listed");
    }
    await userEvent.click(
      within(hostTerm).getByRole("button", { name: "Move up" }),
    );
    await waitFor(() =>
      expect(
        within(panel)
          .getAllByRole("listitem")
          .map((item) => item.querySelector("span")?.textContent),
      ).toEqual(["Status, ascending", "Host, ascending", "Cores, descending"]),
    );
    await expect(
      canvas.getByRole("columnheader", { name: "Status" }),
    ).toHaveAttribute("aria-sort", "ascending");
  };

  const playNothingStated: Play = async ({ canvas }) => {
    await expect(
      await canvas.findByText("Not sorted: the source documents no order."),
    ).toBeInTheDocument();
  };
</script>

<!-- The reader's ordering as a list (status, then cores largest first, then host), each term named by its field, with its direction. Move a term up or down to change its precedence, or remove it; the table's headers follow, and only the first term's heading reports the sort. It is the path to an ordering of several terms that needs no Shift key, and it is deliberately rough: its design comes later. -->
<Story name="Default" play={playDefault} parameters={showConsumerCode({ parts: ["DataViews", "createColumns"], columns: columnsCode, prepare: `provider.store.query.setSort([
  { field: "status", direction: "asc" },
  { field: "cores", direction: "desc" },
  { field: "name", direction: "asc" },
]);`, markup: `<DataViews {provider}>
  <DataViewsSortPanel />
  <DataViewsTable {columns} label="Machines" />
</DataViews>` })}>
  {#snippet template(args)}<MachineRoot options={{ prepare: sortByThree }}><DataViewsSortPanel {...args} /><DataViewsTable {columns} label="Machines" /></MachineRoot>{/snippet}
</Story>

<!-- While the reader states no term, the panel says what orders the rows (here nothing, since this source documents no order) rather than showing an empty list. -->
<Story name="Nothing stated" exportName="NothingStated" play={playNothingStated} parameters={showConsumerCode({ parts: ["DataViews"], columns: columnsCode, markup: `<DataViews {provider}>
  <DataViewsSortPanel />
</DataViews>` })}>
  {#snippet template(args)}<MachineRoot><DataViewsSortPanel {...args} /><DataViewsTable {columns} label="Machines" /></MachineRoot>{/snippet}
</Story>
