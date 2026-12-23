<script lang="ts">
  import type { Filters } from "@canonical/dataviews-core/bindings";
  import { getRoot } from "../DataViews/context.js";

  let {
    action,
    filters,
    class: className,
  }: {
    action: {
      readonly id: string;
      readonly label: string;
      /** Where it leads until scripts run. */
      readonly href?: string | null;
    };
    filters: Filters;
    class: string;
  } = $props();

  const uid = $props.id();
  const root = getRoot();
</script>

{#if root.hydrated}
  <button
    type="button"
    id={uid}
    class={["ds button tertiary", className]}
    data-control={action.id}
    onclick={() => filters.choose(action.id)}>{action.label}</button
  >
{:else if action.href}
  <a id={uid} class={className} href={action.href}>{action.label}</a>
{/if}
