<script lang="ts" module>
  import { Button } from "@canonical/svelte-ds-global";
  import { defineMeta } from "@storybook/addon-svelte-csf";
  import {
    categorizedItems,
    disabledItems,
    flatItemsWithCounts,
    longFlatItems,
    nonSelectableGroupItems,
  } from "../../../storybook/combobox-popover/fixtures.js";
  import Component from "./ComboboxPopover.svelte";
  import type { ComboboxPopoverProps } from "./types.js";

  const { Story } = defineMeta({
    title: "subcomponents/ComboboxPopover",
    component: Component,
    args: {
      items: longFlatItems.slice(0, 6),
      listLabel: "Options",
    },
  });

  let overlayOpen = $state(false);
  let overlaySelected = $state<string[]>(["item-2-1"]);
</script>

{#snippet template(args: ComboboxPopoverProps)}
  <div style="max-inline-size: 300px">
    <Component {...args} />
  </div>
{/snippet}

<!-- Flat single-select options list without search or footer. -->
<Story
  name="Default"
  {template}
  args={{
    items: longFlatItems.slice(0, 6),
    selectedValues: ["item-2"],
  }}
/>

<!-- Multi-select flat list with checkboxes, bold selected labels, and trailing muted counts. -->
<Story
  name="Multi Select With Counts"
  {template}
  args={{
    items: flatItemsWithCounts,
    multiple: true,
    selectedValues: ["item-2"],
  }}
/>

<!-- Collapsible category groups with tri-state checkboxes, group count badges, and ungrouped options. -->
<Story
  name="Grouped Categories"
  {template}
  args={{
    items: categorizedItems,
    multiple: true,
    showGroupCounts: true,
    selectedValues: ["item-2-1", "item-2-2"],
  }}
/>

<!-- Category groups that expand and collapse without group-level selection checkboxes. -->
<Story
  name="Non Selectable Groups"
  {template}
  args={{
    items: nonSelectableGroupItems,
    multiple: true,
    selectedValues: ["eu-west-1"],
  }}
/>

<!-- Complete popover with search input, scrollable 8-row list, and sticky Select all / Clear / Reset footer. -->
<Story
  name="With Search And Footer"
  {template}
  args={{
    items: longFlatItems,
    multiple: true,
    showSearch: true,
    showFooter: true,
    selectedValues: ["item-1", "item-3"],
    initialSelectedValues: ["item-1"],
  }}
/>

<!-- Categorized filter popover combining search, collapsible groups, live badges, and footer actions. -->
<Story
  name="Categorized With Search And Footer"
  {template}
  args={{
    items: categorizedItems,
    multiple: true,
    showSearch: true,
    showGroupCounts: true,
    showFooter: true,
    selectedValues: ["item-2-1", "item-2-2"],
    initialSelectedValues: ["item-2-1"],
  }}
/>

<!-- Disabled category group and disabled options in selected and unselected states. -->
<Story
  name="Disabled States"
  {template}
  args={{
    items: disabledItems,
    multiple: true,
    showGroupCounts: true,
    selectedValues: ["d-2-1", "d-2-2"],
  }}
/>

<!-- Empty state shown in place of the list when no options match. -->
<Story
  name="Empty State"
  {template}
  args={{
    items: [],
    showSearch: true,
    showFooter: true,
    searchValue: "nonexistent",
  }}
/>

<!-- Native top-layer popover opened and closed from a trigger button. -->
<Story
  name="Native Popover Overlay"
  asChild
  parameters={{
    docs: {
      story: {
        inline: false,
        iframeHeight: "480px",
      },
    },
  }}
>
  <div style="max-inline-size: 300px">
    <Button
      type="button"
      importance="secondary"
      style="anchor-name: --story-combobox-trigger"
      aria-expanded={overlayOpen}
      onclick={() => {
        overlayOpen = !overlayOpen;
      }}
    >
      {overlayOpen ? "Close options" : `Filter (${overlaySelected.length})`}
    </Button>
    <Component
      items={categorizedItems}
      listLabel="Options"
      multiple
      showSearch
      showGroupCounts
      showFooter
      popover="manual"
      open={overlayOpen}
      bind:selectedValues={overlaySelected}
      initialSelectedValues={["item-2-1"]}
      style="position-anchor: --story-combobox-trigger; inline-size: 300px"
    />
  </div>
</Story>
