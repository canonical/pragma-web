<script lang="ts" module>
  import { defineMeta } from "@storybook/svelte-vite";
  import { expect, within } from "storybook/test";
  import type { ComponentProps } from "svelte";
  import ExampleChips from "../../../storybook/blocks/ExampleChips.svelte";
  import ServerDrawing from "../../../storybook/ServerDrawing.svelte";
  import { QueryChip } from "../../component/QueryChip/index.js";
  import QueryChips from "./QueryChips.svelte";

  /**
   * The set of clauses that narrow a collection, each shown as one query
   * chip, in a wrapping row with one accessible name.
   */
  const { Story } = defineMeta({
    title: "groups/QueryChips",
    tags: ["experimental"],
    component: QueryChips,
  });

  type Play = NonNullable<ComponentProps<typeof Story>["play"]>;

  const playWrapping: Play = async ({ canvasElement }) => {
    // A long chip fits the row, its text cut short, rather than overflowing.
    const list = await within(canvasElement).findByRole("list");
    await expect(list.scrollWidth).toBeLessThanOrEqual(list.clientWidth);
  };
</script>

<!-- The clauses that narrow a collection, as one named list. -->
<Story name="Default">
  {#snippet template()}<ExampleChips label="Filters" />{/snippet}
</Story>

<!-- The chips wrap onto new lines when the row runs out of room. -->
<Story name="Wrapping" play={playWrapping}>
  {#snippet template()}<div style="inline-size: 20rem"><ExampleChips label="Filters"><QueryChip onremove={() => {}} removeLabel="Remove description"><QueryChip.Segment>description</QueryChip.Segment><QueryChip.Segment condition="match">contains</QueryChip.Segment><QueryChip.Segment>a value far too long to fit on one line of this row</QueryChip.Segment></QueryChip></ExampleChips></div>{/snippet}
</Story>

<!-- Named by a visible heading through `aria-labelledby`. -->
<Story name="Named by heading" exportName="NamedByHeading">
  {#snippet template()}<section><h2 id="applied-filters">Applied filters</h2><ExampleChips aria-labelledby="applied-filters" /></section>{/snippet}
</Story>

<!-- What a server sends before any script runs. -->
<Story name="Without scripts" exportName="WithoutScripts">
  {#snippet template()}<ServerDrawing page={ExampleChips} props={{ label: "Filters" }} />{/snippet}
</Story>
