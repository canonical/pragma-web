<script lang="ts" module>
  import { defineMeta } from "@storybook/svelte-vite";
  import * as fixtures from "../../../storybook/fixtures.options.js";
  import Component from "./SelectInput.svelte";

  // Presentational stories render the input directly, with no form decorator.
  const { Story } = defineMeta({
    title: "subcomponents/SelectInput",
    component: Component,
  });
</script>

<Story name="Default" args={{ name: "select", options: fixtures.fruits }} />

<Story
  name="With Option Groups"
  args={{ name: "select_groups", options: fixtures.fruitGroups }}
/>

<Story name="With Children">
  {#snippet template()}
    <Component name="select_children">
      <option value="">Choose a fruit…</option>
      <optgroup label="Citrus">
        <option value="lemon">Lemon</option>
        <option value="lime">Lime</option>
      </optgroup>
      <optgroup label="Berries">
        <option value="blueberry">Blueberry</option>
        <option value="strawberry">Strawberry</option>
      </optgroup>
    </Component>
  {/snippet}
</Story>

<Story
  name="Disabled"
  args={{ name: "select_disabled", options: fixtures.fruits, disabled: true }}
/>
