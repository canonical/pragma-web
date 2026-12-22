<script lang="ts" module>
  import { defineMeta } from "@storybook/sveltekit";
  import Component from "./ExampleComponent.svelte";

  const { Story } = defineMeta({
    title: "ExampleComponent",
    component: Component,
  });
</script>

<Story name="Default">
  {#snippet template(args)}
    <Component {...args}><span>Hello world!</span></Component>
  {/snippet}
</Story>
