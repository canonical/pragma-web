<script lang="ts" module>
  import type { Source, SourceRefusal } from "@canonical/dataviews-core";
  import {
    createEmptySource,
    createFailingSource,
    createMachineSource,
    createPendingSource,
    type Machine,
  } from "@canonical/dataviews-core/testing";
  import { defineMeta } from "@storybook/svelte-vite";
  import { expect, userEvent, within } from "storybook/test";
  import type { Component, ComponentProps } from "svelte";
  import { withAppScope } from "../../../storybook/decorators.js";
  import dropControls from "../../../storybook/dropControls.js";
  import type { StoryWords } from "../../../storybook/types.js";
  import GuideMachines from "./GuideMachines.svelte";
  import RecordList from "./RecordList.svelte";

  const { Story } = defineMeta({
    title: "Documentation/Guides/Build your own renderer",
    // The guide's page is this folder's documentation.
    tags: ["!autodocs", "experimental"],
    component: RecordList as unknown as Component<StoryWords>,
    decorators: [withAppScope],
    // Each step gives its list all but the words, which alone an input edits.
    argTypes: dropControls(
      "provider",
      "label",
      "nameRecord",
      "selectable",
      "sortBy",
    ),
  });

  type Play = NonNullable<ComponentProps<typeof Story>["play"]>;

  /** A source that refuses every ordering while its index rebuilds. */
  const createRebuildingSource = (): Source<Machine> => {
    const refusal: SourceRefusal = {
      part: "sort",
      code: "unsupported-combination",
      field: "name",
      operator: null,
      reason: "the index is rebuilding",
    };
    return {
      ...createMachineSource(),
      listRefusals: (query) => (query.slice.sort.length > 0 ? [refusal] : []),
    };
  };

  const playSelectionAndSort: Play = async ({ canvas }) => {
    const descending = canvas.getByRole("button", { name: "Sort descending" });
    await userEvent.click(descending);
    await expect(descending).toHaveAttribute("aria-pressed", "true");
  };

  const playSortRefused: Play = async ({ canvas }) => {
    await userEvent.click(
      canvas.getByRole("button", { name: "Sort ascending" }),
    );
    await expect(
      within(canvas.getByRole("group", { name: "Sort by host" })).getByRole(
        "status",
      ),
    ).toHaveTextContent("Sort unchanged: the index is rebuilding.");
  };

  const playConnectedTwin: Play = async ({ canvas }) => {
    const list = within(canvas.getByRole("region", { name: "Machines" }));
    const [first] = list.getAllByRole("checkbox");
    if (first === undefined) throw new Error("the list drew no checkbox");
    await userEvent.click(first);
    const table = within(canvas.getByRole("table", { name: "Machine table" }));
    await expect(
      table.getByRole("checkbox", {
        name: first.getAttribute("aria-label") ?? "",
      }),
    ).toBeChecked();
  };
</script>

<!-- Step 1: one list item for each row on the page, and nothing else. -->
<Story name="A plain list" exportName="APlainList" argTypes={dropControls("messages", "labels")}>
  {#snippet template()}<GuideMachines list="plain" />{/snippet}
</Story>

<!-- Step 2: the source has not answered yet, so the list says it is loading. -->
<Story name="Status loading" exportName="StatusLoading">
  {#snippet template(args)}<GuideMachines {...args} list="status" source={createPendingSource} />{/snippet}
</Story>

<!-- Step 2: the source failed, and its reason stands in place of the rows. -->
<Story name="Status failed" exportName="StatusFailed">
  {#snippet template(args)}<GuideMachines {...args} list="status" source={createFailingSource} />{/snippet}
</Story>

<!-- Step 2: the collection holds nothing yet. -->
<Story name="Status no data" exportName="StatusNoData">
  {#snippet template(args)}<GuideMachines {...args} list="status" source={createEmptySource} />{/snippet}
</Story>

<!-- Step 2: the search matches no machine. -->
<Story name="Status no match" exportName="StatusNoMatch">
  {#snippet template(args)}<GuideMachines {...args} list="status" query="q=nothing-matches&page=1&size=5" />{/snippet}
</Story>

<!-- Step 3: a checkbox for each record, and a sort the source can run. -->
<Story name="Selection and sort" exportName="SelectionAndSort" play={playSelectionAndSort}>
  {#snippet template(args)}<GuideMachines {...args} list="standalone" />{/snippet}
</Story>

<!-- Step 3: the source refuses the sort, and the list says why. -->
<Story name="Sort refused" exportName="SortRefused" play={playSortRefused}>
  {#snippet template(args)}<GuideMachines {...args} list="standalone" source={createRebuildingSource} />{/snippet}
</Story>

<!-- Step 4: the connected twin inside a root, beside the root's table. The search and the pagination move both, and a record selected in one is selected in the other. -->
<Story name="Connected twin" exportName="ConnectedTwin" play={playConnectedTwin}>
  {#snippet template(args)}<GuideMachines {...args} list="connected" />{/snippet}
</Story>
