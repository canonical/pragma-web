<script lang="ts">
  import TooltipEngine from "./TooltipEngine.svelte";
  import type { TooltipEngineProps } from "./types.js";

  type Props = Omit<TooltipEngineProps, "children" | "message"> & {
    /** The message text, reactive. */
    text: string;
    /** The label of the target button, reactive. */
    label?: string;
    /** Whether the target button is disabled. */
    disabled?: boolean;
  };

  const { text, label = "Target", disabled, ...rest }: Props = $props();
</script>

<TooltipEngine {...rest}>
  {#snippet message()}{text}{/snippet}
  {#snippet children(target)}
    <button type="button" {disabled} {...target}>{label}</button>
  {/snippet}
</TooltipEngine>
