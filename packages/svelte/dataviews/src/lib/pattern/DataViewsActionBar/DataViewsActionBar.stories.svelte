<script lang="ts" module>
  import { defineMeta } from "@storybook/svelte-vite";
  import { expect, userEvent, waitFor, within } from "storybook/test";
  import type { ComponentProps } from "svelte";
  import {
    machinesSelectedCode,
    selectionActionCode,
  } from "../../../storybook/actions/actionsCode.js";
  import ManagedMachines from "../../../storybook/actions/ManagedMachines.svelte";
  import { withAppScope } from "../../../storybook/decorators.js";
  import dropControls from "../../../storybook/dropControls.js";
  import showConsumerCode from "../../../storybook/showConsumerCode.js";
  import DataViewsActionBar from "./DataViewsActionBar.svelte";

  /**
   * The action bar reads the enclosing root. It is drawn only while rows are
   * selected: their count, the actions placed in it, and a control that
   * clears the selection.
   */
  const { Story } = defineMeta({
    title: "patterns/DataViews/Controls/ActionBar",
    tags: ["experimental"],
    component: DataViewsActionBar,
    decorators: [withAppScope],
    // Each story places its own actions and indicator, which no control can
    // edit.
    argTypes: dropControls("indicator", "children"),
    parameters: { docs: { story: { inline: false, iframeHeight: "360px" } } },
  });

  type Play = NonNullable<ComponentProps<typeof Story>["play"]>;

  const columnsCode = `export const columns = createColumns({
  collection: machineCollection,
  columns: [
    { field: "name", header: "Host" },
    { field: "status", header: "Status" },
    { field: "owner", header: "Owner" },
  ],
});`;

  /** A story's consumer code: the collection, its action bar and its actions. */
  const spellActionsCode = ({
    prepare,
    indicator = false,
  }: {
    readonly prepare?: string | undefined;
    readonly indicator?: boolean | undefined;
  } = {}) =>
    showConsumerCode({
      parts: ["DataViews", "createColumns"],
      imports: `import { archiveMachines } from "./machines.js";
import SelectionAction from "./SelectionAction.svelte";${indicator ? '\nimport MachinesSelected from "./MachinesSelected.svelte";' : ""}`,
      columns: columnsCode,
      files: `${selectionActionCode}${indicator ? `\n\n${machinesSelectedCode}` : ""}`,
      source: `createArraySource({
  rows: machines,
  collection: machineCollection,
  actions: {
    archive: { targets: "explicit", limit: null },
    delete: { targets: "explicit", limit: null },
  },
  runAction: ({ action, targets }) => archiveMachines(action, targets),
})`,
      query: "page=1&size=5",
      prepare,
      markup: `<DataViews {provider}>
  <DataViewsTable {columns} label="Machines" selectable getRowLabel={(machine) => machine.name} />
  <DataViewsPagination sizes={[5, 10]} />
  <DataViewsActionBar>${indicator ? "\n    {#snippet indicator()}<MachinesSelected />{/snippet}" : ""}
    <SelectionAction action="archive">Archive</SelectionAction>
    <SelectionAction action="delete">Delete</SelectionAction>
  </DataViewsActionBar>
</DataViews>`,
    });

  const selectTwo = `provider.store.selection.add(["m-02", "m-06"]);`;

  const playNothingSelected: Play = async ({ canvas }) => {
    await waitFor(() =>
      expect(canvas.getByRole("status")).toHaveTextContent(
        "Showing 1–5 out of 12 machines",
      ),
    );
    await expect(canvas.queryByRole("group")).toBeNull();
  };

  const playTwoSelected: Play = async ({ canvas }) => {
    const bar = await canvas.findByRole("group", { name: "Selection actions" });
    await expect(bar).toHaveTextContent("2 machines selected");
    await expect(
      canvas.getByRole("button", { name: "Deselect 2 machines" }),
    ).toBeEnabled();
    await expect(canvas.getByRole("button", { name: "Archive" })).toBeEnabled();
  };

  const playSelectedAcrossPages: Play = async ({ canvas }) => {
    await expect(
      await canvas.findByRole("checkbox", { name: "Select birch.example.com" }),
    ).toBeChecked();
    await expect(
      canvas.getByRole("group", { name: "Selection actions" }),
    ).toHaveTextContent("2 machines selected");
  };

  const playCustomIndicator: Play = async ({ canvas }) => {
    const bar = await canvas.findByRole("group", {
      name: "Selection actions",
    });
    await expect(within(bar).getByRole("status")).toHaveTextContent(
      "2 machines selected",
    );
  };

  const playArchived: Play = async ({ canvas }) => {
    const archive = await canvas.findByRole("button", { name: "Archive" });
    await userEvent.click(archive);
    await waitFor(() => expect(canvas.queryByRole("group")).toBeNull());
    await waitFor(() =>
      expect(canvas.getByRole("status")).toHaveTextContent(
        "Showing 1–5 out of 10 machines",
      ),
    );
  };
</script>

<!-- The table and the pagination bar, and no action bar. It appears with the first selection. -->
<Story name="Nothing selected" exportName="NothingSelected" play={playNothingSelected} parameters={spellActionsCode()}>
  {#snippet template(args)}<ManagedMachines {...args} />{/snippet}
</Story>

<!-- The bar counts them, offers the actions placed in it, a destructive one in the button's destructive colour, and a deselect named with what it clears. It is drawn on the design system's contrasted surface. -->
<Story name="Two selected" exportName="TwoSelected" play={playTwoSelected} parameters={spellActionsCode({ prepare: selectTwo })}>
  {#snippet template(args)}<ManagedMachines {...args} select={["m-02", "m-06"]} />{/snippet}
</Story>

<!-- Birch is on this page and ironwood on the second. The count is the whole selection, not the rows on screen. -->
<Story name="Selected across pages" exportName="SelectedAcrossPages" play={playSelectedAcrossPages} parameters={spellActionsCode({ prepare: `provider.store.selection.add(["m-02", "m-09"]);` })}>
  {#snippet template(args)}<ManagedMachines {...args} select={["m-02", "m-09"]} />{/snippet}
</Story>

<!-- A caller's indicator: a count that names what is selected. It reads the selection itself, and announces it as the default count does. When the persistent selection panel ships, its trigger takes this place. -->
<Story name="Custom indicator" exportName="CustomIndicator" play={playCustomIndicator} parameters={spellActionsCode({ prepare: selectTwo, indicator: true })}>
  {#snippet template(args)}<ManagedMachines {...args} select={["m-02", "m-06"]} counted />{/snippet}
</Story>

<!-- Two machines were selected and Archive was pressed. The source archived both, they left the collection and the selection, and with nothing left selected the bar went with them. Ten machines remain. -->
<Story name="Archived" play={playArchived} parameters={spellActionsCode({ prepare: selectTwo })}>
  {#snippet template(args)}<ManagedMachines {...args} select={["m-02", "m-06"]} />{/snippet}
</Story>
