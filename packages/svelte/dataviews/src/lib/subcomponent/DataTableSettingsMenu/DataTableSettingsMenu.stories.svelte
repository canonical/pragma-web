<script lang="ts" module>
  import { machineCollection } from "@canonical/dataviews-core/testing";
  import { defineMeta } from "@storybook/svelte-vite";
  import { expect, userEvent, waitFor, within } from "storybook/test";
  import type { Component, ComponentProps } from "svelte";
  import { withAppScope } from "../../../storybook/decorators.js";
  import MachineRoot from "../../../storybook/MachineRoot.svelte";
  import showConsumerCode from "../../../storybook/showConsumerCode.js";
  import type {
    MachineProvider,
    StoryWords,
  } from "../../../storybook/types.js";
  import { createColumns } from "../../columns/index.js";
  import { DataViewsTable } from "../../pattern/DataViewsTable/index.js";
  import DataTableSettingsMenu from "./DataTableSettingsMenu.svelte";

  /** What a caller gives the menu's button, and the root's words. */
  type StoryArgs = StoryWords & { class?: string; id?: string; style?: string };

  /**
   * The table's settings: a button that ends the header, and a menu of each
   * column's visibility and place, with a reset. It is given to a table with
   * an `id` as its `settings`.
   */
  const { Story } = defineMeta({
    title: "subcomponents/DataTableSettingsMenu",
    tags: ["experimental"],
    component: DataTableSettingsMenu as unknown as Component<StoryArgs>,
    decorators: [withAppScope],
    // The menu is a top-layer popover, so docs preview each story in its own
    // frame, tall enough for the open menu.
    parameters: { docs: { story: { inline: false, iframeHeight: "440px" } } },
    // The columns come from the table and the words from the root.
    argTypes: {
      class: {
        control: "text",
        description: "Classes for the menu's button, merged with its own.",
        table: { type: { summary: "string" } },
      },
      id: {
        control: "text",
        description: "The button's id.",
        table: { type: { summary: "string" } },
      },
      style: {
        control: "text",
        description: "Inline styles for the menu's button.",
        table: { type: { summary: "string" } },
      },
    },
  });

  type Play = NonNullable<ComponentProps<typeof Story>["play"]>;
  type Canvas = Parameters<Play>[0]["canvas"];

  const columns = createColumns({
    collection: machineCollection,
    columns: [
      { field: "name", header: "Host", hideable: false, sortable: true },
      { field: "status", header: "Status", sortable: true },
      { field: "cores", header: "Cores", sortable: true },
      { field: "owner", header: "Owner" },
    ],
  });

  const columnsCode = `export const columns = createColumns({
  collection: machineCollection,
  columns: [
    { field: "name", header: "Host", hideable: false, sortable: true },
    { field: "status", header: "Status", sortable: true },
    { field: "cores", header: "Cores", sortable: true },
    { field: "owner", header: "Owner" },
  ],
});`;

  const markup = `<DataViews {provider}>
  <DataViewsTable id="machines" {columns} label="Machines">
    {#snippet settings()}<DataTableSettingsMenu {...menu} />{/snippet}
  </DataViewsTable>
</DataViews>`;

  const code = showConsumerCode({
    parts: ["DataViews", "createColumns"],
    columns: columnsCode,
    markup,
  });

  /** Close the open settings menu from its button, leaving the story at rest. */
  const closeMenu = async (canvas: Canvas): Promise<void> => {
    const trigger = canvas.getByRole("button", { name: "Table settings" });
    await userEvent.click(trigger);
    await waitFor(() =>
      expect(trigger).toHaveAttribute("aria-expanded", "false"),
    );
  };

  /** Hide the owner and put the status first before the story is drawn. */
  const arrangeForTheViewer = (provider: MachineProvider): void => {
    provider.store.preferences.arrange({
      "table.machines.order": ["status", "name", "cores", "owner"],
      "table.machines.hidden": ["owner"],
    });
  };

  const playDefault: Play = async ({ canvas }) => {
    await userEvent.click(
      await canvas.findByRole("button", { name: "Table settings" }),
    );
    await expect(
      await within(document.body).findByRole("menuitem", {
        name: "Host is always shown",
      }),
    ).toBeInTheDocument();
    await closeMenu(canvas);
  };

  const playWithoutALocation: Play = async ({ canvas }) => {
    const trigger = await canvas.findByRole("button", {
      name: "Table settings",
    });
    await expect(trigger).toBeVisible();
    await expect(trigger).toBeEnabled();
  };

  const playHideAColumn: Play = async ({ canvas }) => {
    const trigger = canvas.getByRole("button", { name: "Table settings" });
    await userEvent.click(trigger);
    await userEvent.click(
      await within(document.body).findByRole("menuitem", {
        name: "Hide Owner",
      }),
    );
    await waitFor(() =>
      expect(
        canvas.queryByRole("columnheader", { name: "Owner" }),
      ).not.toBeInTheDocument(),
    );
    await expect(
      canvas.getByRole("button", { name: "Table settings" }),
    ).toHaveFocus();
  };

  const playArrangedByTheViewer: Play = async ({ canvas }) => {
    await userEvent.click(
      await canvas.findByRole("button", { name: "Table settings" }),
    );
    const menu = await within(document.body).findByRole("menu", {
      name: "Table settings",
    });
    await expect(
      within(menu).getAllByRole("menuitem").at(0),
    ).toHaveAccessibleName("Hide Status");
    await expect(
      within(menu).getByRole("menuitem", { name: "Show Owner" }),
    ).toBeInTheDocument();
    await closeMenu(canvas);
  };
</script>

{#snippet collection({ messages, ...menu }: StoryArgs, prepare?: (provider: MachineProvider) => void)}<MachineRoot {messages} options={{ prepare }}><DataViewsTable id="machines" {columns} label="Machines">{#snippet settings()}<DataTableSettingsMenu {...menu} />{/snippet}</DataViewsTable></MachineRoot>{/snippet}

<!-- The settings button ends the table's header. Its menu lists every column with a toggle named for it, Move left and Move right, then Reset table settings. Host is declared `hideable: false`, so its menu says it is always shown; the last column shown can never be hidden. -->
<Story name="Default" play={playDefault} parameters={code}>
  {#snippet template(args)}{@render collection(args)}{/snippet}
</Story>

<!-- No change leads anywhere before scripts run, so the button is drawn disabled and hidden until scripting can drive it. Here scripts run, so it shows, enabled, and opens the menu. -->
<Story name="Without A Location" exportName="WithoutALocation" play={playWithoutALocation} parameters={code}>
  {#snippet template(args)}{@render collection(args)}{/snippet}
</Story>

<!-- Choosing Hide Owner takes the column out of this table, says so, and returns focus to the settings button. -->
<Story name="Hide a column" exportName="HideAColumn" play={playHideAColumn} parameters={code}>
  {#snippet template(args)}{@render collection(args)}{/snippet}
</Story>

<!-- The status moved first and the owner hidden. The menu lists the columns in that order, the owner with Show in place of Hide; Reset table settings returns the declared arrangement. -->
<Story name="Arranged by the viewer" exportName="ArrangedByTheViewer" play={playArrangedByTheViewer} parameters={showConsumerCode({ parts: ["DataViews", "createColumns"], columns: columnsCode, prepare: `provider.store.preferences.arrange({
  "table.machines.order": ["status", "name", "cores", "owner"],
  "table.machines.hidden": ["owner"],
});`, markup })}>
  {#snippet template(args)}{@render collection(args, arrangeForTheViewer)}{/snippet}
</Story>
