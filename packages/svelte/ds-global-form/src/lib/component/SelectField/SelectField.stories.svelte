<script lang="ts" module>
  import { defineMeta } from "@storybook/svelte-vite";
  import * as decorators from "../../../storybook/decorators.js";
  import * as fixtures from "../../../storybook/fixtures.options.js";
  import Component from "./SelectField.svelte";

  // Field-tier stories run inside a form decorator (the Form shell around
  // the label/description/error chrome).
  const { Story } = defineMeta({
    title: "components/SelectField",
    component: Component,
    decorators: [decorators.form()],
  });
</script>

<Story name="Default" args={{ name: "select", label: "Select", options: fixtures.fruits }} />

<Story
  name="With Option Groups"
  args={{ name: "select_groups", label: "Select", options: fixtures.fruitGroups }}
/>

<Story name="With Children">
  {#snippet template()}
    <Component name="select_children" label="Select">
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
  args={{ name: "select_disabled", label: "Select", options: fixtures.fruits, disabled: true }}
/>
