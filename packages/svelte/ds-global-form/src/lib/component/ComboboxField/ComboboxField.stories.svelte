<script lang="ts" module>
  import { defineMeta } from "@storybook/addon-svelte-csf";
  import {
    categorizedItems,
    longFlatItems,
  } from "../../../storybook/combobox-popover/fixtures.js";
  import * as decorators from "../../../storybook/decorators.js";
  import * as optionFixtures from "../../../storybook/fixtures.options.js";
  import Component from "./ComboboxField.svelte";
  import type { ComboboxFieldProps } from "./types.js";

  const { Story } = defineMeta({
    title: "components/ComboboxField",
    component: Component,
    decorators: [decorators.form()],
    args: {
      name: "fruit",
      label: "Fruit",
      options: optionFixtures.fruits,
    },
    parameters: {
      docs: {
        story: {
          inline: false,
          iframeHeight: "480px",
        },
      },
    },
  });
</script>

{#snippet template(args: Record<string, unknown>)}
  <div style="max-inline-size: 300px">
    <Component {...(args as ComboboxFieldProps)} />
  </div>
{/snippet}

<!-- Single-select combobox field bound to a form. -->
<Story
  name="Default"
  {template}
  args={{
    name: "fruit",
    label: "Fruit",
    description: "Type to filter available fruits.",
    placeholder: "Select a fruit",
    options: optionFixtures.fruits,
    value: "apple",
  }}
/>

<!-- Multi-select combobox field with removable chips, count badge, and footer actions. -->
<Story
  name="Multiple"
  {template}
  args={{
    name: "fruits",
    label: "Fruits",
    multiple: true,
    showFooter: true,
    initialSelectedValues: ["apple", "banana"],
    placeholder: "Type to add",
    options: optionFixtures.fruits,
    value: ["apple", "banana"],
  }}
/>

<!-- Categorized multi-select field with collapsible groups, counts, badges, and footer actions. -->
<Story
  name="Grouped With Counts And Footer"
  {template}
  args={{
    name: "categories",
    label: "Categories",
    multiple: true,
    showGroupCounts: true,
    showFooter: true,
    initialSelectedValues: ["item-2-1", "item-2-2"],
    placeholder: "Type to add",
    options: categorizedItems,
    value: ["item-2-1", "item-2-2"],
  }}
/>

<!-- Overflowing chips: clipped to one row when closed, wraps to 3 scrollable rows when focused. -->
<Story
  name="Overflow Chips"
  {template}
  args={{
    name: "overflow",
    label: "Selected items",
    multiple: true,
    showFooter: true,
    placeholder: "Type to add",
    options: longFlatItems,
    value: [
      "item-1",
      "item-2",
      "item-3",
      "item-4",
      "item-5",
      "item-6",
      "item-7",
      "item-8",
      "item-9",
    ],
  }}
/>

<!-- Validation error state showing the error message and danger bottom border. -->
<Story
  name="With Validation Error"
  {template}
  args={{
    name: "invalidFruit",
    label: "Label",
    options: optionFixtures.fruits,
    value: "apple",
    error: "Choose a valid option",
  }}
/>

<!-- Read-only combobox field with locked indicator. -->
<Story
  name="Read Only"
  {template}
  args={{
    name: "locked",
    label: "Locked fruit",
    readonly: true,
    options: optionFixtures.fruits,
    value: "apple",
  }}
/>

<!-- Disabled combobox field. -->
<Story
  name="Disabled"
  {template}
  args={{
    name: "disabled",
    label: "Disabled fruit",
    disabled: true,
    options: optionFixtures.fruits,
    value: "banana",
  }}
/>
