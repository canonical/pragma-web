<script lang="ts">
  import { isPlainClick } from "@canonical/dataviews-core/bindings";
  import Icon from "../common/Icon.svelte";

  let {
    label,
    icon,
    class: className,
    href,
    reachable,
    onnavigate,
  }: {
    label: string;
    icon: string;
    class: string;
    href: string | null;
    reachable: boolean;
    onnavigate: () => void;
  } = $props();
</script>

{#if reachable && href !== null}
  <a
    class={["ds page-control", className]}
    {href}
    aria-label={label}
    onclick={(event) => {
      if (!isPlainClick(event)) return;
      event.preventDefault();
      onnavigate();
    }}><Icon {icon} /></a
  >
{:else}
  <button
    type="button"
    class={["ds button icon-button tertiary", className]}
    aria-label={label}
    disabled={!reachable}
    onclick={onnavigate}><Icon {icon} /></button
  >
{/if}
