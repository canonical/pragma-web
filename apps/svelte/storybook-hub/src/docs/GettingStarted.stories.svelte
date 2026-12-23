<script lang="ts" module>
  import { MODIFIER_FAMILIES } from "@canonical/ds-types";
  import { Badge } from "@canonical/svelte-ds-global";
  import { defineMeta } from "@storybook/svelte-vite";

  const { Story } = defineMeta({
    title: "Docs/Getting Started/Examples",
    parameters: { layout: "padded" },
    tags: ["!autodocs"],
  });
</script>

<Story name="Quick start">
  <Badge value={5} severity="information" />
</Story>

<Story name="Modifiers">
  <div class="row">
    <Badge value={5} />
    {#each MODIFIER_FAMILIES.severity as severity (severity)}
      <Badge value={5} {severity} />
    {/each}
  </div>
</Story>

<Story name="Theme forcing">
  <div class="row">
    {#each ["light", "dark"] as scheme (scheme)}
      <div
        class="{scheme} surface"
        style="padding: var(--space-200); background: var(--surface-color-background, var(--color-background)); color: var(--color-text);"
      >
        <span>{scheme}</span>
        <Badge value={3} severity="information" />
      </div>
    {/each}
  </div>
</Story>
