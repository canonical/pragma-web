<script lang="ts">
  import Icon from "../common/Icon.svelte";
  import isPlainClick from "../utils/isPlainClick.js";

  let {
    label,
    icon,
    class: className,
    destination,
    reachable,
    onnavigate,
  }: {
    label: string;
    icon: string;
    class: string;
    destination: string | null;
    reachable: boolean;
    onnavigate: () => void;
  } = $props();
</script>

{#if reachable && destination !== null}
  <a
    class={["ds page-control", className]}
    href={`?${destination}`}
    onclick={(event) => {
      if (isPlainClick(event)) {
        event.preventDefault();
        onnavigate();
      }
    }}><span class="icon"><Icon {icon} aria-label={label} /></span></a
  >
{:else}
  <button
    type="button"
    class={[
      "ds button icon-button tertiary",
      destination === null && "scripted",
      className,
    ]}
    aria-label={label}
    disabled={!reachable}
    onclick={onnavigate}><span class="icon"><Icon {icon} /></span></button
  >
{/if}
