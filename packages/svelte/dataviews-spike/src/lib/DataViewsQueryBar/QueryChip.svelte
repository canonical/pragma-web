<script lang="ts">
  import type {
    QueryBar,
    QueryBarClause,
  } from "@canonical/dataviews-core/bindings";
  import type { HTMLInputAttributes } from "svelte/elements";
  import Icon from "../common/Icon.svelte";
  import { getRoot } from "../DataViews/context.js";

  let {
    clause,
    bar,
    tabStop,
    combobox,
  }: {
    clause: QueryBarClause;
    bar: QueryBar;
    tabStop: string;
    /** What makes an input the one the suggestions belong to. */
    combobox: (id: string, describedBy: string) => HTMLInputAttributes;
  } = $props();

  const uid = $props.id();
  const root = getRoot();
  const { removeId, removeLabel, removeHref, refusal, parts, entry } =
    $derived(clause);
  const roving = (id: string) => ({
    "data-control": id,
    tabindex: tabStop === id ? 0 : -1,
  });
  // Spoken by the remove control where it takes focus, read inline where
  // nothing does.
  const isSpoken = $derived(root.hydrated || removeHref !== null);
  const removal = $derived({
    class: "remove",
    "aria-label": removeLabel,
    "aria-describedby":
      refusal !== null && isSpoken ? `${uid}-refusal` : undefined,
    ...(root.hydrated ? roving(removeId) : {}),
  });
</script>

{#snippet field()}
  {#if entry !== null}
    <!-- Keyed by its name, so each part's field is a new focus. -->
    {#key entry.label}
      <span
        class="ds query-chip-entry"
        data-invalid={entry.fault === null ? undefined : ""}
      >
        <input
          {...combobox(
            entry.id,
            [entry.format && `${uid}-format`, entry.fault && `${uid}-fault`]
              .filter(Boolean)
              .join(" "),
          )}
          {...roving(entry.id)}
          type="text"
          class="input"
          aria-label={entry.label}
          aria-invalid={entry.fault === null ? undefined : true}
          bind:value={() => entry.value, (text) => bar.type(entry.id, text)}
        />
        {#if entry.template !== null}
          <span class="template" aria-hidden="true"
            ><span class="typed">{entry.value}</span>{entry.template.slice(
              entry.value.length,
            )}</span
          >
        {/if}
        {#if entry.suffix !== null}<span class="suffix">{entry.suffix}</span
          >{/if}
        {#if entry.format !== null}<span id="{uid}-format" hidden
            >{entry.format}</span
          >{/if}
        {#if entry.fault !== null}<span id="{uid}-fault" hidden
            >{entry.fault}</span
          >{/if}
      </span>
    {/key}
  {/if}
{/snippet}

<span id={clause.id} class={["ds query-chip", refusal !== null && "error"]}>
  <span
    class="body"
    role={root.hydrated && refusal === null ? "group" : undefined}
    aria-label={root.hydrated && refusal === null ? clause.label : undefined}
  >
    {#each parts as part, at (part.id)}
      {#if entry?.position === at}{@render field()}{/if}
      {#if root.hydrated && refusal === null}
        <button
          {...roving(part.id)}
          type="button"
          class="ds query-chip-segment"
          data-condition={part.condition}
          aria-label={part.spoken}
          onclick={() => bar.edit(part.id)}
          ><span class="text">{part.shown}</span></button
        >
      {:else}
        <span class="ds query-chip-segment" data-condition={part.condition}>
          {#if part.spoken === null}
            <span class="text">{part.shown}</span>
          {:else}
            <span class="text" aria-hidden="true">{part.shown}</span>
            <span class="assistive">{part.spoken}</span>
          {/if}
        </span>
      {/if}
    {/each}
    {#if entry !== null && entry.position >= parts.length}
      {@render field()}
    {/if}
    {#if refusal !== null}
      <span id="{uid}-refusal" class="assistive" hidden={isSpoken}
        >{refusal}</span
      >
    {/if}
  </span>
  {#if !root.hydrated && removeHref !== null}
    <a {...removal} id="{uid}-remove" href={removeHref}><Icon icon="close" /></a>
  {:else}
    <button
      {...removal}
      id="{uid}-remove"
      type="button"
      disabled={!root.hydrated}
      onclick={() => bar.remove(clause.id)}><Icon icon="close" /></button
    >
  {/if}
</span>
