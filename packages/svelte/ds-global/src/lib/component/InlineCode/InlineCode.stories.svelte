<script lang="ts" module>
  import { defineMeta } from "@storybook/addon-svelte-csf";
  import Component from "./InlineCode.svelte";

  /**
   * This component is used to display code inline or as a standalone block.
   */
  const { Story } = defineMeta({
    title: "components/InlineCode",
    component: Component,
    tags: ["autodocs"],
    argTypes: {
      children: { control: false },
    },
  });
</script>

<Story name="Default">
  {#snippet template({ children: _, ...args })}
    <Component {...args}>npm install @canonical/svelte-ds-global</Component>
  {/snippet}
</Story>

<Story name="WithinText">
  {#snippet template()}
    <p class="p">
      Install the Ubuntu snap with <Component>snap install juju</Component>,
      then bootstrap a controller by running
      <Component>juju bootstrap</Component> against your cloud of choice.
      Configuration lives in <Component>~/.local/share/juju</Component> by
      default.
    </p>
  {/snippet}
</Story>
