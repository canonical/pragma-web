/** The sample of an action over the selection, as an application writes one. */
export const selectionActionCode = `<!-- SelectionAction.svelte -->
<script lang="ts">
  import { getDataViews } from "@canonical/dataviews-svelte";
  import type { Snippet } from "svelte";
  import { machineCollection } from "./machines.js";

  const {
    action,
    destructive = false,
    icon,
    children,
  }: {
    action: string;
    destructive?: boolean;
    /** The name of an icon the page serves at /icons. */
    icon?: string;
    children: Snippet;
  } = $props();

  const dv = getDataViews(machineCollection);
</script>

<button
  type="button"
  class={["ds button tertiary", { destructive }]}
  onclick={() => { void dv.runAction?.({ action }); }}
>
  {#if icon}
    <span class="icon">
      <svg class="ds icon" viewBox="0 0 16 16" aria-hidden="true">
        <use href="/icons/{icon}.svg#{icon}"></use>
      </svg>
    </span>
  {/if}
  <span class="label">{@render children()}</span>
</button>`;

/** The sample of a count that names what is selected. */
export const machinesSelectedCode = `<!-- MachinesSelected.svelte -->
<script lang="ts">
  import { getDataViews } from "@canonical/dataviews-svelte";
  import { machineCollection } from "./machines.js";

  const dv = getDataViews(machineCollection);
  const count = $derived(dv.selection.ids.size);
</script>

<span role="status" class="indicator">
  {count} {count === 1 ? "machine" : "machines"} selected
</span>`;
