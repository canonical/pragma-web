<script lang="ts" module>
  import type { ViewDraft } from "@canonical/dataviews-core";
  import { defineMeta } from "@storybook/svelte-vite";
  import { expect, userEvent, waitFor, within } from "storybook/test";
  import type { Component, ComponentProps } from "svelte";
  import { DataViews } from "../../lib/pattern/DataViews/index.js";
  import ConnectedMachines from "../../storybook/composition/ConnectedMachines.svelte";
  import startOverSource from "../../storybook/composition/StartOver.svelte?raw";
  import { withAppScope } from "../../storybook/decorators.js";
  import dropControls from "../../storybook/dropControls.js";
  import showConsumerCode from "../../storybook/showConsumerCode.js";
  import spellPublicImports from "../../storybook/spellPublicImports.js";
  import type { StoryWords } from "../../storybook/types.js";

  /**
   * One provider, and every part reading it: none of them takes a copy of the
   * query, the window or the selection.
   */
  const { Story } = defineMeta({
    title: "Documentation/Guides/Composition",
    tags: ["experimental"],
    component: DataViews as unknown as Component<StoryWords>,
    decorators: [withAppScope],
    argTypes: dropControls("provider"),
  });

  type Play = NonNullable<ComponentProps<typeof Story>["play"]>;
  type Canvas = Parameters<Play>[0]["canvas"];

  const columnsCode = `export const columns = createColumns({
  collection: machineCollection,
  columns: [
    { field: "name" },
    { field: "status" },
    { field: "cores" },
    { field: "owner" },
  ],
});`;

  const partsCode = `  <DataViewsSearch label="Search machines" />
  <DataViewsFilters />
  <DataViewsTable {columns} label="Machines" selectable getRowLabel={(machine) => machine.name} />
  <DataViewsPagination sizes={[5, 10, 25]} />
  <DataViewsActionBar />`;

  /** The code the stories of a query in the URL show. */
  const queryInTheUrlCode = showConsumerCode({
    parts: ["DataViews", "createColumns"],
    core: ["createWindowNavigation"],
    imports: 'import { platform } from "./router.js";',
    columns: columnsCode,
    navigation: "createWindowNavigation({ platform })",
    markup: `<DataViews {provider}>
${partsCode}
</DataViews>`,
  });

  /** A saved view the screen's store opens with. */
  const failedMachines: ViewDraft = {
    id: "failed-machines",
    name: "Failed machines",
    query: "status=failed",
    presentation: {},
  };

  /** The pagination bar's summary: the filters hold status regions of their own. */
  const getSummary = (canvas: Canvas): HTMLElement =>
    within(canvas.getByRole("navigation", { name: "Pagination" })).getByRole(
      "status",
    );

  const playConnectedParts: Play = async ({ canvas }) => {
    await waitFor(() =>
      expect(getSummary(canvas)).toHaveTextContent(
        "Showing 1–5 out of 12 machines",
      ),
    );
    await expect(
      canvas.getByRole("group", { name: "Selection actions" }),
    ).toHaveTextContent("2 machines selected");
    await expect(
      canvas.getByRole("group", { name: "Saved views" }),
    ).toBeVisible();
  };

  const playQueryInTheUrl: Play = async ({ canvas }) => {
    await waitFor(() =>
      expect(canvas.getByRole("checkbox", { name: "failed" })).toBeChecked(),
    );
    await waitFor(() =>
      expect(getSummary(canvas)).toHaveTextContent(
        "Showing 1–3 out of 3 machines",
      ),
    );
    await userEvent.click(canvas.getByRole("checkbox", { name: "running" }));
    await waitFor(() =>
      expect(canvas.getByLabelText("Location")).toHaveTextContent(
        /status=failed.*status=running|status=running.*status=failed/,
      ),
    );
    await waitFor(() =>
      expect(getSummary(canvas)).toHaveTextContent(
        "Showing 1–9 out of 9 machines",
      ),
    );
  };

  const playStartingOver: Play = async ({ canvas }) => {
    await waitFor(() =>
      expect(getSummary(canvas)).toHaveTextContent(
        "Showing 1–3 out of 3 machines",
      ),
    );
    const startOver = canvas.getByRole("button", { name: "Start over" });
    await userEvent.click(startOver);
    await waitFor(() =>
      expect(getSummary(canvas)).toHaveTextContent(
        "Showing 1–5 out of 12 machines",
      ),
    );
    await expect(startOver).toHaveAttribute("aria-disabled", "true");
    await expect(startOver).toHaveFocus();
  };

  const playLinkWithARefusedFilter: Play = async ({ canvas }) => {
    await expect(
      await canvas.findByText(
        'This link could not be followed: "melted" is not an option of "status".',
      ),
    ).toBeInTheDocument();
    const refusals = canvas.getByRole("list", {
      name: "Not applied from the link",
    });
    await expect(
      within(refusals).getByRole("button", { name: "Clear Status" }),
    ).toBeInTheDocument();
    await expect(canvas.getByLabelText("Location")).toHaveTextContent(
      "status=melted",
    );
  };

  const playLinkWithARefusedSort: Play = async ({ canvas }) => {
    await waitFor(() =>
      expect(getSummary(canvas)).toHaveTextContent(
        "Showing 1–12 out of 12 machines",
      ),
    );
    const refusals = canvas.getByRole("list", {
      name: "Not applied from the link",
    });
    await expect(refusals).toHaveTextContent(
      'Sort: "colour" is not a field of this collection.',
    );
    await expect(within(refusals).queryByRole("button")).toBeNull();
  };
</script>

<!-- The whole screen: one provider over a source, a location and a store of saved views, and every part reading it. The views open a query, the filters edit it, the table shows the rows that answer it, the action bar acts on the selection, and the pagination bar pages the window. None of them takes a copy of the query, the window or the selection; the URL and the store follow the provider, which owns both loops. -->
<Story name="Connected parts" exportName="ConnectedParts" play={playConnectedParts} parameters={showConsumerCode({ parts: ["DataViews", "createColumns"], core: ["createWindowNavigation"], imports: 'import { platform } from "./router.js";', columns: columnsCode, navigation: "createWindowNavigation({ platform })", store: true, query: "page=1&size=5", markup: `<DataViews {provider}>
  <DataViewsSavedViews />
${partsCode}
</DataViews>` })}>
  {#snippet template(args)}<ConnectedMachines {...args} views={[failedMachines]} select={["m-02", "m-06"]} between="nothing" />{/snippet}
</Story>

<!-- The location arrived carrying `status=failed`, so the provider adopted it, and running machines were then added in the filters, which wrote the query back to the location as a history entry: a filter is a step Back returns from, while typing in the search replaces the entry. A link carrying a clause the source refuses stays in the URL, and the filters list it with its reasons. -->
<Story name="Query in the URL" exportName="QueryInTheUrl" play={playQueryInTheUrl} parameters={queryInTheUrlCode}>
  {#snippet template(args)}<ConnectedMachines {...args} params="status=failed" />{/snippet}
</Story>

<!-- The location arrived carrying `status=failed`, and the control puts back the state the provider was built with, in the location too. -->
<Story name="Start over" exportName="StartingOver" play={playStartingOver} parameters={showConsumerCode({ parts: ["DataViews", "createColumns"], core: ["createWindowNavigation"], imports: `import { platform } from "./router.js";
import StartOver from "./StartOver.svelte";`, columns: columnsCode, files: `<!-- StartOver.svelte -->
${spellPublicImports(startOverSource).trimEnd()}`, navigation: "createWindowNavigation({ platform })", query: "page=1&size=5", markup: `<DataViews {provider}>
${partsCode.replace("  <DataViewsTable", "  <StartOver store={provider.store} />\n  <DataViewsTable")}
</DataViews>` })}>
  {#snippet template(args)}<ConnectedMachines {...args} params="status=failed&page=1&size=5" between="start-over" />{/snippet}
</Story>

<!-- The link carried `status=melted`, which is no status a machine has. Leaving it out would show every machine, wider than the link asked for, so nothing runs: the table says the link could not be followed and why, and the filters list the clause with a Clear control. Clearing it removes the clause from the URL, and the query runs over all twelve machines. -->
<Story name="Link with a refused filter" exportName="LinkWithARefusedFilter" play={playLinkWithARefusedFilter} parameters={queryInTheUrlCode}>
  {#snippet template(args)}<ConnectedMachines {...args} params="status=melted" />{/snippet}
</Story>

<!-- The link asked to order by a field the machines do not have. An ordering narrows nothing, so the rows come in the source's own order and the filters list the refused sort, with nothing to clear. -->
<Story name="Link with a refused sort" exportName="LinkWithARefusedSort" play={playLinkWithARefusedSort} parameters={queryInTheUrlCode}>
  {#snippet template(args)}<ConnectedMachines {...args} params="sort=colour__asc" />{/snippet}
</Story>
