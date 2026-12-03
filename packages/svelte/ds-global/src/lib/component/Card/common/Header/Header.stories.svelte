<script lang="ts" module>
  import { defineMeta } from "@storybook/addon-svelte-csf";
  import Component from "./Header.svelte";

  /**
   * `Card.Header` holds the card's title. It merges with a `Card.Content`
   * that follows it: no divider is drawn between them.
   */
  const { Story } = defineMeta({
    title: "components/Card/Header",
    component: Component,
    tags: ["autodocs"],
    argTypes: {
      children: { control: false },
    },
  });
</script>

<!-- Default header with content. -->
<Story name="Default">
  {#snippet template({ children: _, ...args })}
    <div class="ds card" style="max-width: 400px; border: 1px solid #e5e5e5;">
      <Component {...args}>Card Header</Component>
    </div>
  {/snippet}
</Story>
