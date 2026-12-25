<script lang="ts" module>
  import { defineMeta } from "@storybook/svelte-vite";
  import { expect } from "storybook/test";
  import type { Component, ComponentProps } from "svelte";
  import { withAppScope } from "../../../storybook/decorators.js";
  import dropControls from "../../../storybook/dropControls.js";
  import Instances from "../../../storybook/Instances.svelte";
  import mixedRecordsCode from "../../../storybook/mixedRecordsCode.js";
  import DataViewsTable from "./DataViewsTable.svelte";

  /**
   * A collection of records of several types in one table: a field that
   * applies to some types alone is a dash on the others, read as "Not
   * applicable", and its heading says which types it applies to.
   */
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

<Story name="Mixed Records" exportName="MixedRecords" args={{ label: "Instances" }} play={playMixedRecords} parameters={{ consumerCode: mixedRecordsCode }}>
  {#snippet template(args)}<Instances {...args} />{/snippet}
</Story>
