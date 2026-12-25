<script lang="ts" module>
  import { defineMeta } from "@storybook/svelte-vite";
  import { expect, within } from "storybook/test";
  import type { Component, ComponentProps } from "svelte";
  import ExampleChips from "../../../storybook/blocks/ExampleChips.svelte";
  import {
    namedByHeadingCode,
    spellChipsList,
    wrappingCode,
  } from "../../../storybook/blocks/queryChipCode.js";
  import showBlockCode from "../../../storybook/blocks/showBlockCode.js";
  import dropControls from "../../../storybook/dropControls.js";
  import ServerDrawing from "../../../storybook/ServerDrawing.svelte";
  import { QueryChip } from "../../component/QueryChip/index.js";
  import QueryChips from "./QueryChips.svelte";

  /** The names a list may take: its own chips are drawn by the story. */
  type StoryArgs = { label?: string; "aria-labelledby"?: string };

  /**
   * The set of clauses that narrow a collection, each shown as one query
   * chip, in a wrapping row with one accessible name.
   */
  const { Story } = defineMeta({
    title: "groups/QueryChips",
    tags: ["experimental"],
    component: QueryChips as unknown as Component<StoryArgs>,
    args: { label: "Filters" },
  });

  const playWithoutScripts: Play = async ({ canvasElement }) => {
    await expect(
      within(canvasElement).getByRole("list", { name: "Filters" }),
    ).toBeInTheDocument();
  };

  type Play = NonNullable<ComponentProps<typeof Story>["play"]>;

  const playWrapping: Play = async ({ canvasElement }) => {
    // A long chip fits the row, its text cut short, rather than overflowing.
    const list = await within(canvasElement).findByRole("list");
    await expect(list.scrollWidth).toBeLessThanOrEqual(list.clientWidth);
  };
</script>

<!-- The clauses that narrow a collection, as one named list. -->
<Story name="Default" parameters={showBlockCode(spellChipsList())}>
  {#snippet template(args)}<ExampleChips {...args} />{/snippet}
</Story>

<!-- The chips wrap onto new lines when the row runs out of room. -->
<Story name="Wrapping" play={playWrapping} parameters={showBlockCode(wrappingCode)}>
  {#snippet template(args)}<div style="inline-size: 20rem"><ExampleChips {...args}><QueryChip onremove={() => {}} removeLabel="Remove description"><QueryChip.Segment>description</QueryChip.Segment><QueryChip.Segment condition="match">contains</QueryChip.Segment><QueryChip.Segment>a value far too long to fit on one line of this row</QueryChip.Segment></QueryChip></ExampleChips></div>{/snippet}
</Story>

<!-- Named by a visible heading through `aria-labelledby`. -->
<Story name="Named by heading" exportName="NamedByHeading" argTypes={dropControls("label", "aria-labelledby")} parameters={showBlockCode(namedByHeadingCode)}>
  {#snippet template()}<section><h2 id="applied-filters">Applied filters</h2><ExampleChips aria-labelledby="applied-filters" /></section>{/snippet}
</Story>

<!-- What a server sends before any script runs. -->
<Story name="Without scripts" exportName="WithoutScripts" play={playWithoutScripts} parameters={showBlockCode(spellChipsList())}>
  {#snippet template(args)}<ServerDrawing page={ExampleChips} props={args} />{/snippet}
</Story>
