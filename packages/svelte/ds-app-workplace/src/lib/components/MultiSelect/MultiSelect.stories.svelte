<script lang="ts" module>
  import { defineMeta } from "@storybook/addon-svelte-csf";
  import { fn } from "storybook/test";
  import type { ComponentProps } from "svelte";
  import MultiSelect from "./MultiSelect.svelte";
  import Interactive from "./story.fixtures.svelte";

  const { Story } = defineMeta({
    title: "Components/MultiSelect",
    component: MultiSelect,
    tags: ["autodocs"],
    args: {
      label: "Discipline",
      allLabel: "All",
      searchLabel: "Search disciplines",
      noMatchesLabel: "No matching disciplines",
      selectedCountLabel: (count: number) => `${count} selected`,
      options: [
        { value: "design", label: "Design" },
        { value: "engineering", label: "Engineering" },
        { value: "product", label: "Product" },
      ],
      selected: [],
      onchange: fn(),
    },
    parameters: {
      layout: "centered",
      docs: { story: { inline: false, iframeHeight: "360px" } },
    },
  });
</script>

{#snippet interactive(args: ComponentProps<typeof MultiSelect>)}
  <Interactive {...args} />
{/snippet}

<Story name="Default" template={interactive} />
<Story name="One choice" args={{ selected: ["design"] }} template={interactive} />
<Story name="Multiple choices" args={{ selected: ["design", "product"] }} template={interactive} />
<Story name="Disabled" args={{ disabled: true }} />
<Story name="Empty" args={{ options: [] }} template={interactive} />
