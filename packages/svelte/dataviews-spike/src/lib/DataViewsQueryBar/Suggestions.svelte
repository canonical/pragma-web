<script lang="ts">
  import type {
    QueryBar,
    QueryBarState,
  } from "@canonical/dataviews-core/bindings";

  let {
    uid,
    label,
    suggestions,
    bar,
  }: {
    uid: string;
    label: string;
    suggestions: QueryBarState["suggestions"];
    bar: QueryBar;
  } = $props();

  const isOpen = $derived(suggestions.status !== "closed");
  const list = $derived(
    suggestions.status === "open" || suggestions.status === "loading"
      ? suggestions
      : { options: [], highlighted: null },
  );
  const footer = $derived(
    suggestions.status === "closed" ? null : suggestions.footer,
  );
  let popover: HTMLElement;
  // Shows and hides the list, which the platform keeps on the top layer.
  $effect(() => {
    popover.togglePopover(isOpen);
  });
</script>

<!-- A press anywhere in the list keeps focus on the entry. -->
<!-- svelte-ignore a11y_no_static_element_interactions -->
<div
  bind:this={popover}
  popover="manual"
  class="ds query-input-suggestions surface"
  onmousedown={(event) => event.preventDefault()}
>
  <!-- svelte-ignore a11y_interactive_supports_focus -->
  <div
    id="{uid}-listbox"
    role="listbox"
    aria-label={label}
    onmouseleave={() => bar.highlight(null)}
  >
    {#each list.options as { id, label: text, hint, current } (id)}
      {@const isHighlighted = id === list.highlighted}
      <!-- The entry keeps the focus and takes the list's keys. -->
      <!-- svelte-ignore a11y_click_events_have_key_events -->
      <!-- svelte-ignore a11y_interactive_supports_focus -->
      <div
        id="{uid}-option-{encodeURIComponent(id)}"
        role="option"
        class="option"
        aria-label={[text, hint].filter(Boolean).join(", ")}
        aria-selected={isHighlighted}
        aria-disabled={current}
        aria-current={current ? "true" : undefined}
        onmousemove={() => {
          if (!isHighlighted) bar.highlight(current ? null : id);
        }}
        onclick={() => {
          if (!current) bar.choose(id);
        }}
        {@attach (option) => {
          if (isHighlighted) option.scrollIntoView?.({ block: "nearest" });
        }}
      >
        <span class="option-label">{text}</span>
        {#if hint !== null}<span class="option-hint">{hint}</span>{/if}
      </div>
    {/each}
  </div>
  {#if suggestions.status === "empty"}
    <span class="empty" aria-hidden="true">{suggestions.text}</span>
  {/if}
  {#if footer !== null}
    <span id="{uid}-footer" class="footer">{footer}</span>
  {/if}
</div>
