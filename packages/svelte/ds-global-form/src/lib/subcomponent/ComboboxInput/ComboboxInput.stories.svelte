<script lang="ts" module>
  import { defineMeta } from "@storybook/addon-svelte-csf";
  import {
    categorizedItems,
    flatItemsWithCounts,
    longFlatItems,
  } from "../../../storybook/combobox-popover/fixtures.js";
  import * as optionFixtures from "../../../storybook/fixtures.options.js";
  import Component from "./ComboboxInput.svelte";
  import type { ComboboxInputProps } from "./types.js";

  const { Story } = defineMeta({
    title: "subcomponents/ComboboxInput",
    component: Component,
    parameters: {
      docs: {
        story: {
          inline: false,
          iframeHeight: "480px",
        },
      },
    },
    args: {
      "aria-label": "Fruit",
      options: optionFixtures.fruits,
      placeholder: "Type to filter",
    },
  });
</script>

{#snippet template(args: ComboboxInputProps)}
  <div style="max-inline-size: 300px">
    <Component {...args} />
  </div>
{/snippet}

<!-- Single-select combobox input with chevron suffix. -->
<Story
  name="Default"
  {template}
  args={{
    "aria-label": "Fruit",
    options: optionFixtures.fruits,
    placeholder: "Select a fruit",
  }}
/>

<!-- Multi-select combobox input showing inline removable chips and a count badge suffix. -->
<Story
  name="Multiple"
  {template}
  args={{
    "aria-label": "Options",
    multiple: true,
    options: flatItemsWithCounts,
    value: ["item-1", "item-2"],
    placeholder: "Type to add",
    showFooter: true,
    initialSelectedValues: ["item-1"],
  }}
/>

<!-- Multi-select combobox input with collapsible category groups, group count badges, and footer actions. -->
<Story
  name="Grouped With Counts And Footer"
  {template}
  args={{
    "aria-label": "Categories",
    multiple: true,
    options: categorizedItems,
    value: ["item-2-1", "item-2-2"],
    placeholder: "Type to add",
    showGroupCounts: true,
    showFooter: true,
    initialSelectedValues: ["item-2-1"],
  }}
/>

<!-- Trigger overflow: single-row clipped when closed, wraps up to 3 rows then scrolls when focused. -->
<Story
  name="Overflow Chips"
  {template}
  args={{
    "aria-label": "Items",
    multiple: true,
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
    placeholder: "Type to add",
    showFooter: true,
  }}
/>

<!-- Read-only combobox input displaying the lock indicator and non-removable chips. -->
<Story
  name="Read Only"
  {template}
  args={{
    "aria-label": "Locked selection",
    multiple: true,
    readonly: true,
    options: longFlatItems,
    value: ["item-1", "item-2"],
  }}
/>

<!-- Disabled combobox input in multi-select state. -->
<Story
  name="Disabled"
  {template}
  args={{
    "aria-label": "Disabled options",
    multiple: true,
    disabled: true,
    options: longFlatItems,
    value: ["item-1", "item-2"],
  }}
/>

<!-- Invalid state highlighting the trigger bottom border and focus ring in the error color. -->
<Story
  name="Invalid"
  {template}
  args={{
    "aria-label": "Invalid selection",
    "aria-invalid": true,
    options: optionFixtures.fruits,
    value: "apple",
  }}
/>
