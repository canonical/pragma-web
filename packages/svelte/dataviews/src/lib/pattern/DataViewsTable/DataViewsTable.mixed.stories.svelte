<script lang="ts" module>
  import { defineMeta } from "@storybook/svelte-vite";
  import { expect } from "storybook/test";
  import type { Component, ComponentProps } from "svelte";
  import { withAppScope } from "../../../storybook/decorators.js";
  import dropControls from "../../../storybook/dropControls.js";
  import Instances from "../../../storybook/Instances.svelte";
  import mixedRecordsCode from "../../../storybook/mixedRecordsCode.js";
  import DataViewsTable from "./DataViewsTable.svelte";

  const { Story } = defineMeta({
    title: "patterns/DataViews/Renderers/DataTable/Mixed records",
    tags: ["experimental"],
    // The story supplies its provider and columns: its name is its only arg.
    component: DataViewsTable as unknown as Component<{ label: string }>,
    decorators: [withAppScope],
    argTypes: dropControls(
      "provider",
      "columns",
      "label",
      "id",
      "selectable",
      "tableProps",
      "virtualization",
      "messages",
      "labels",
    ),
  });

  type Play = NonNullable<ComponentProps<typeof Story>["play"]>;

  const playMixedRecords: Play = async ({ canvas }) => {
    await expect(
      await canvas.findByRole("checkbox", { name: "Select db (vm)" }),
    ).toBeVisible();
    await expect(canvas.getByText("from ubuntu/24.04")).toBeVisible();
    await expect(canvas.getByText("on 8 cores")).toBeVisible();
    await expect(canvas.getAllByRole("cell", { name: "eu-west" })).toHaveLength(
      3,
    );
    await expect(
      canvas.getAllByRole("cell", { name: "Not applicable" }),
    ).toHaveLength(6);
    await expect(
      canvas.getByRole("columnheader", { name: "Cores" }),
    ).toHaveAccessibleDescription("Applies to vm");
  };
</script>

<!-- Records of several types: containers and virtual machines in one table. Image applies to containers and Cores to virtual machines, so each draws a dash, read as "Not applicable", where it does not apply, and each heading is described by the types it applies to. Region reads a nested field by its dot path. The Runs cell narrows on the record's type and reads the field that type carries. -->
<Story name="Mixed Records" exportName="MixedRecords" args={{ label: "Instances" }} play={playMixedRecords} parameters={{ consumerCode: mixedRecordsCode }}>
  {#snippet template(args)}<Instances {...args} />{/snippet}
</Story>
