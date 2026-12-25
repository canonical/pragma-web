<script lang="ts" module>
  import { defineMeta } from "@storybook/svelte-vite";
  import { gridCode } from "../../../../../storybook/blocks/filterOptionsCode.js";
  import StatusWords from "../../../../../storybook/blocks/StatusWords.svelte";
  import showBlockCode from "../../../../../storybook/blocks/showBlockCode.js";
  import TagWords from "../../../../../storybook/blocks/TagWords.svelte";
  import { withAppScope } from "../../../../../storybook/decorators.js";
  import { FilterOptions } from "../../index.js";
  import Grid from "./Grid.svelte";

  /**
   * Several filters, one per line: each filter's name in a fixed column, its
   * words beside it.
   */
  const { Story } = defineMeta({
    title: "components/FilterOptions/Grid",
    tags: ["experimental"],
    component: Grid,
    decorators: [withAppScope],
  });

  const owners = [
    { value: "Any", label: "Any", current: true, onselect: () => undefined },
    {
      value: "Has an owner",
      label: "Has an owner",
      current: false,
      onselect: () => undefined,
    },
    {
      value: "No owner",
      label: "No owner",
      current: false,
      onselect: () => undefined,
    },
  ];
</script>

<!-- Several filters, one per line: the names in a fixed column, the words of each starting on one edge. Narrow the frame to stack them. -->
<Story name="Default" parameters={showBlockCode(gridCode)}>
  {#snippet template()}<Grid><StatusWords initial="deployed" /><TagWords /><FilterOptions label="Owner" options={owners} /></Grid>{/snippet}
</Story>
