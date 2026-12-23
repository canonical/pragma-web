<script lang="ts">
  import type { Snippet } from "svelte";
  import Icon from "../common/Icon.svelte";
  import { getRoot } from "../DataViews/context.js";
  import readChannel from "../reactivity/readChannel.js";

  let {
    label,
    indicator,
    children,
  }: {
    label?: string | undefined;
    /** What stands for the count. */
    indicator?: Snippet | undefined;
    children?: Snippet | undefined;
  } = $props();

  const root = getRoot();
  const { selection } = $derived(root.provider.store);
  const count = $derived(readChannel(selection.state).ids.size);
  const counted = $derived({ count, noun: root.names.noun });

  let bar = $state<HTMLElement>();
  let origin: EventTarget | null = null;
  let hadFocus = false;
  // Reads who has the focus before the bar goes with its selection.
  $effect.pre(() => {
    hadFocus = count === 0 && bar?.contains(document.activeElement) === true;
  });
  // Gives it back to where it came into the bar from.
  $effect(() => {
    if (count > 0 || !hadFocus) return;
    if (origin instanceof HTMLElement && origin.isConnected) origin.focus();
  });
</script>

{#if count > 0}
  <fieldset
    bind:this={bar}
    aria-label={label ?? root.messages.actionBar}
    class="ds data-table-action-bar contrasted"
    onfocusin={({ currentTarget, relatedTarget }) => {
      if (!currentTarget.contains(relatedTarget as Node | null)) {
        origin = relatedTarget;
      }
    }}
  >
    {#if indicator}
      {@render indicator()}
    {:else}
      <span role="status" class="indicator"
        >{root.messages.rowsSelected(counted)}</span
      >
    {/if}
    {@render children?.()}
    <button
      type="button"
      class="ds button icon-button tertiary deselect"
      aria-label={root.messages.clearSelection(counted)}
      onclick={() => selection.clear()}><Icon icon="close" /></button
    >
  </fieldset>
{/if}
