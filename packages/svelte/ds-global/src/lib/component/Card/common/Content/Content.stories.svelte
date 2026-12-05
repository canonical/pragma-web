<script lang="ts" module>
  import { defineMeta } from "@storybook/addon-svelte-csf";
  import Component from "./Content.svelte";

  /**
   * `Card.Content` is the main content area within a Card, providing the
   * default slot for card content.
   */
  const { Story } = defineMeta({
    title: "components/Card/Content",
    component: Component,
    tags: ["autodocs"],
    argTypes: {
      children: { control: false },
      class: {
        control: { type: "text" },
        description: "Additional CSS classes",
      },
    },
  });
</script>

<Story name="Default">
  {#snippet template({ children: _, ...args })}
    <Component {...args}>
      <h4>Card content</h4>
      <p>This is the main content area of the card.</p>
      <ul>
        <li>First item</li>
        <li>Second item</li>
        <li>Third item</li>
      </ul>
    </Component>
  {/snippet}
</Story>
