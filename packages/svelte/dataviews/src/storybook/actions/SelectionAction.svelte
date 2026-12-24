<script lang="ts">
  import { machineCollection } from "@canonical/dataviews-core/testing";
  import type { Snippet } from "svelte";
  import { Button } from "../../lib/common/Button/index.js";
  import getDataViews from "../../lib/scope/getDataViews.js";

  const {
    action,
    destructive = false,
    icon,
    children,
  }: {
    /** The source's action the button runs over the selection. */
    action: string;
    /** Draws the button in the destructive colour. */
    destructive?: boolean | undefined;
    icon?: string | undefined;
    children: Snippet;
  } = $props();

  const dv = getDataViews(machineCollection);
</script>

<Button type="button" importance="tertiary" class={destructive ? "destructive" : undefined} {icon} onclick={() => { void dv.runAction?.({ action }); }}>{@render children()}</Button>

<!-- @component
One action over the selection: pressed, it runs through the provider, which
takes the selection as its targets, calls the source's action and removes the
targets that succeed from the selection.
-->
