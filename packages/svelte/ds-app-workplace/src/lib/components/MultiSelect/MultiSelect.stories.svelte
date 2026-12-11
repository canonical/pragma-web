<script lang="ts" module>
  import { defineMeta } from "@storybook/addon-svelte-csf";
  import { fn } from "storybook/test";
  import type { ComponentProps } from "svelte";
  import { DropdownButton } from "../DropdownButton/index.js";
  import MultiSelect from "./MultiSelect.svelte";
  import { products, productsWithCounts } from "./story.fixtures.js";
  import Interactive from "./story.fixtures.svelte";

  const productArgs = {
    label: "Product",
    searchLabel: "Search products",
    noMatchesLabel: "No matching products",
    options: products,
  };

  const longOptions = [
    {
      value: "platform",
      label: "Platform Engineering and Developer Experience",
    },
    {
      value: "security",
      label: "Security Engineering, Compliance and Certification",
    },
    { value: "sales", label: "Enterprise Sales and Customer Success" },
  ];

  const { Story } = defineMeta({
    title: "Components/MultiSelect",
    component: MultiSelect,
    tags: ["autodocs"],
    args: {
      label: "Discipline",
      allLabel: "All",
      searchLabel: "Search disciplines",
      clearLabel: "Clear selection",
      selectionClearedLabel: "Selection cleared.",
      keyboardInstructions:
        "Use Up and Down to move between options and Space to select or deselect.",
      noMatchesLabel: "No matching disciplines",
      selectedCountLabel: (count: number) => `${count} selected`,
      resultCountLabel: (count: number) =>
        count === 1 ? "1 result" : `${count} results`,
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
<Story
  name="All selected"
  args={{ selected: ["design", "engineering", "product"] }}
  template={interactive}
/>
<Story name="Many options" args={productArgs} template={interactive} />
<Story
  name="Many options with counts"
  args={{ ...productArgs, options: productsWithCounts }}
  template={interactive}
/>
<Story
  name="Many options with selections"
  args={{ ...productArgs, selected: ["juju", "lxd", "maas", "workplace"] }}
  template={interactive}
/>
<Story
  name="Long labels"
  args={{ options: longOptions, selected: ["security"] }}
>
  {#snippet template(args)}
    <div style="inline-size: 18rem; max-inline-size: 100%">
      <Interactive {...args} />
    </div>
  {/snippet}
</Story>
<Story name="Disabled" args={{ disabled: true }} />
<Story
  name="Loading"
  args={{ loading: true, loadingLabel: "Loading disciplines" }}
/>
<Story name="Empty" args={{ options: [] }} template={interactive} />
<Story
  name="Right to left"
  args={{ dir: "rtl", selected: ["design"] }}
  template={interactive}
/>
<Story name="In a filter bar" args={productArgs}>
  {#snippet template(args)}
    <div
      style="display: flex; flex-wrap: wrap; align-items: center; gap: var(--dimension-200, 16px)"
    >
      <Interactive {...args} />
      <Interactive
        {...args}
        label="Discipline"
        searchLabel="Search disciplines"
        noMatchesLabel="No matching disciplines"
        options={[
          { value: "design", label: "Design" },
          { value: "engineering", label: "Engineering" },
          { value: "product", label: "Product" },
        ]}
      />
      <DropdownButton
        aria-label="Sort by"
        groups={[
          [
            { value: "name", label: "Name" },
            { value: "tenure", label: "Tenure" },
          ],
        ]}
        value="name"
      />
    </div>
  {/snippet}
</Story>
