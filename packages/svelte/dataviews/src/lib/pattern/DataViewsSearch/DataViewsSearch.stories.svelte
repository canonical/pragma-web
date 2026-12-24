<script lang="ts" module>
  import { createMemoryNavigation } from "@canonical/dataviews-core";
  import { defineMeta } from "@storybook/svelte-vite";
  import { expect, userEvent, waitFor } from "storybook/test";
  import type { ComponentProps } from "svelte";
  import { withAppScope } from "../../../storybook/decorators.js";
  import SearchedMachines from "../../../storybook/SearchedMachines.svelte";
  import showConsumerCode from "../../../storybook/showConsumerCode.js";
  import DataViewsSearch from "./DataViewsSearch.svelte";

  /**
   * The search reads the enclosing root. Each edit applies as it is typed;
   * before scripts run it is a GET form, where an address can say a search.
   */
  const { Story } = defineMeta({
    title: "patterns/DataViews/Controls/Search",
    tags: ["experimental"],
    component: DataViewsSearch,
    decorators: [withAppScope],
    args: { label: "Search machines" },
  });

  type Play = NonNullable<ComponentProps<typeof Story>["play"]>;
  type Canvas = Parameters<Play>[0]["canvas"];

  const columns = `export const columns = createColumns({
  collection: machineCollection,
  columns: [
    { field: "name", header: "Host" },
    { field: "status", header: "Status" },
    { field: "owner", header: "Owner" },
  ],
});`;

  const markup = `<DataViews {provider}>
  <DataViewsSearch label="Search machines" />
  <DataViewsTable {provider} {columns} label="Machines" />
</DataViews>`;

  /** The table's record rows: every row but the header's. */
  const countRecordRows = (canvas: Canvas) =>
    canvas.getAllByRole("row").length - 1;

  /** The query the provider starts on: hosts and owners matching "ex:a". */
  const searchingAna = "q=ex:a";

  const playDefault: Play = async ({ canvas }) => {
    const input = canvas.getByRole("searchbox", { name: "Search machines" });
    await expect(input).toHaveValue("");
    await waitFor(() => expect(countRecordRows(canvas)).toBe(12));
    // In memory there is nowhere to submit to, so no submit is drawn, and
    // every edit applies as it is typed.
    // By text: a hidden button has no accessible name to query by.
    await expect(
      canvas.queryByText("Search", { selector: "button" }),
    ).toBeNull();
    await userEvent.type(input, "birch");
    await waitFor(() => expect(countRecordRows(canvas)).toBe(1));
  };

  const playSearchApplied: Play = async ({ canvas }) => {
    await expect(
      canvas.getByRole("searchbox", { name: "Search machines" }),
    ).toHaveValue("ex:a");
    await waitFor(() => expect(countRecordRows(canvas)).toBe(1));
  };

  const playSearchInTheUrl: Play = async ({ canvas }) => {
    const input = canvas.getByRole("searchbox", { name: "Search machines" });
    await userEvent.type(input, "elm");
    await waitFor(() =>
      expect(canvas.getByLabelText("Location")).toHaveTextContent(
        "/machines?q=elm&page=1&size=50",
      ),
    );
    await waitFor(() => expect(countRecordRows(canvas)).toBe(1));
  };
</script>

<!-- One labelled search input over the collection's search, which this source reads across host names and owners. Nothing is applied, so every machine shows. -->
<Story name="Default" play={playDefault} parameters={showConsumerCode({ parts: ["DataViews"], columns, markup })}>
  {#snippet template(args)}<SearchedMachines {...args} />{/snippet}
</Story>

<!-- The provider started on a query searching for `ex:a`, and the input shows it. The input is the applied search, not a draft of it: there is no second query to apply or keep in step. -->
<Story name="Search applied" exportName="SearchApplied" play={playSearchApplied} parameters={showConsumerCode({ parts: ["DataViews"], columns, query: searchingAna, markup })}>
  {#snippet template(args)}<SearchedMachines {...args} options={{ query: searchingAna }} />{/snippet}
</Story>

<!-- With a location, every keystroke applies at once and is written to the query string, each write replacing the entry rather than pushing one. A memory location stands in for the browser's here, so the writes show and the page's own address never moves. -->
<Story name="Search in the URL" exportName="SearchInTheUrl" play={playSearchInTheUrl} parameters={showConsumerCode({ parts: ["DataViews"], core: ["createWindowNavigation"], imports: 'import { platform } from "./router.js";', columns, navigation: "createWindowNavigation({ platform })", markup })}>
  {#snippet template(args)}<SearchedMachines {...args} navigation={createMemoryNavigation()} />{/snippet}
</Story>
