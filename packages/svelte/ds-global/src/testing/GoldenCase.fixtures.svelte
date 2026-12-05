<script lang="ts">
  import {
    Tooltip,
    TooltipEngine,
    type TooltipTargetAttributes,
  } from "../lib/component/index.js";
  import {
    goldenIcon,
    goldenMessage,
    goldenTarget,
  } from "./fixtures.goldenCases.js";
  import type { GoldenCase } from "./types.js";

  /** Renders one golden case with the fixed message, icon and target. */
  const { component, props, icon: withIcon }: GoldenCase = $props();
</script>

{#snippet glyph()}{@html goldenIcon}{/snippet}
{#snippet message()}{goldenMessage}{/snippet}
{#snippet target(attributes: TooltipTargetAttributes)}<button type="button" {...attributes}>{goldenTarget.replace(/<[^>]*>/g, "")}</button>{/snippet}

{#if component === "Tooltip"}
  <Tooltip {...props} icon={withIcon ? glyph : undefined}>{goldenMessage}</Tooltip>
{:else}
  <TooltipEngine {...props} {message} icon={withIcon ? glyph : undefined} children={target} />
{/if}
