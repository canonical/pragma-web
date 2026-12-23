<script lang="ts">
  import { getRoot } from "../DataViews/context.js";

  let {
    name,
    href,
    onclear,
  }: {
    name: string;
    /** Where it leads before scripts run. */
    href?: string | null;
    onclear: () => void;
  } = $props();

  const uid = $props.id();
  const root = getRoot();
  const text = $derived(root.messages.clearFilter(name));
</script>

{#if root.hydrated || href === undefined}
  <button
    type="button"
    id={uid}
    class="ds button tertiary clear"
    onclick={onclear}>{text}</button
  >
{:else if href !== null}
  <a id={uid} class="clear" {href}>{text}</a>
{/if}
