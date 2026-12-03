<script lang="ts" module>
  import { defineMeta } from "@storybook/addon-svelte-csf";
  import { fn } from "storybook/test";
  import DropdownButton from "./DropdownButton.svelte";

  const groups = [
    [
      { value: "name", label: "Name" },
      { value: "tenure", label: "Tenure" },
    ],
    [
      { value: "discipline", label: "Discipline" },
      { value: "level", label: "Seniority level", disabled: true },
    ],
  ];

  const { Story } = defineMeta({
    title: "Components/DropdownButton",
    component: DropdownButton,
    tags: ["autodocs"],
    args: {
      "aria-label": "Sort by",
      groups,
      value: "name",
      onValueChange: fn(),
    },
    parameters: {
      layout: "centered",
      // The open menu is a fixed, top-layer popover that would escape an inline preview.
      docs: { story: { inline: false, iframeHeight: "320px" } },
    },
  });
</script>

<Story name="Grouped choices" />
<Story name="Second group selected" args={{ value: "discipline" }} />
<Story name="No selection" args={{ value: undefined, placeholder: "Choose a field" }} />
<Story name="Primary" args={{ importance: "primary" }} />
<Story name="Secondary" args={{ importance: "secondary" }} />
<Story name="Disabled" args={{ disabled: true }} />
<Story name="Loading" args={{ loading: true, loadingLabel: "Loading sort options" }} />
<Story name="Empty" args={{ groups: [], value: undefined, placeholder: "No fields" }} />
<Story name="Right to left" args={{ dir: "rtl" }} />

<Story name="Custom trigger label">
  {#snippet template(args)}
    <DropdownButton {...args}>Sort fields</DropdownButton>
  {/snippet}
</Story>

<Story
  name="Long labels"
  args={{
    groups: [[
      { value: "name", label: "Team member name and preferred display name" },
      { value: "discipline", label: "Engineering discipline and organisational responsibilities" },
    ]],
  }}
>
  {#snippet template(args)}
    <div style="inline-size: 15rem; max-inline-size: 100%">
      <DropdownButton {...args} />
    </div>
  {/snippet}
</Story>