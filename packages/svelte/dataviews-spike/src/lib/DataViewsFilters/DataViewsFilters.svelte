<script lang="ts">
  import { createFilters } from "@canonical/dataviews-core/bindings";
  import HiddenFields from "../common/HiddenFields.svelte";
  import { getRoot } from "../DataViews/context.js";
  import { serveFocus } from "../focus/followFocus.svelte.js";
  import useMachine from "../reactivity/useMachine.svelte.js";
  import FilterAction from "./FilterAction.svelte";
  import FilterControl from "./FilterControl.svelte";

  let {
    id,
    label,
    primary,
  }: {
    id?: string | undefined;
    label?: string | undefined;
    /** The fields drawn first; the others stand under "More filters". */
    primary?: readonly string[] | undefined;
  } = $props();

  const uid = $props.id();
  const root = getRoot();
  let wasOpen = false;
  const filters = useMachine(
    (context, config: { primary: typeof primary }) => {
      const machine = createFilters(context, {
        ...config,
        inputs: root.inputs,
      });
      // "More filters" stays open over another provider.
      if (wasOpen) machine.setMoreOpen(true);
      return machine;
    },
    () => ({ primary }),
  );
  const { groupId, controls, more, refusals, hidden } = $derived(filters.state);

  let details = $state<HTMLDetailsElement>();
  // Tells the machine what a reader opened before scripts ran.
  $effect(() => {
    if (details?.open) filters.machine.setMoreOpen(true);
  });
  // Remembers for the next provider's machine what this one shows.
  $effect(() => {
    wasOpen = more?.open === true;
  });
</script>

<form
  {id}
  method={hidden === null ? undefined : "get"}
  class="ds data-views-filters"
  onsubmit={(event) => {
    event.preventDefault();
    filters.machine.submit();
  }}
  {@attach serveFocus(() => filters.machine)}
>
  <!-- Takes the focus of a control that leaves. Not `reportFocus`: told of a
    leaving between two radios, a control kept for its focus would go, and told
    once a press lands, a stepped number would be two steps of history. -->
  <fieldset
    class="group"
    tabindex="-1"
    data-control={groupId}
    onfocusin={({ target }) =>
      filters.machine.arrive(
        (target as Element).closest<HTMLElement>("[data-control]")?.dataset[
          "control"
        ] ?? groupId,
      )}
    onfocusout={({ currentTarget, relatedTarget }) => {
      if (!currentTarget.contains(relatedTarget as Node | null)) {
        filters.machine.leave();
      }
    }}
  >
    <legend class="legend">{label ?? root.messages.filters}</legend>
    {#each controls as control (control.id)}
      <FilterControl {control} filters={filters.machine} />
    {/each}
    {#if more !== null}
      <details
        bind:this={details}
        class="more"
        open={more.open}
        ontoggle={({ currentTarget }) =>
          filters.machine.setMoreOpen(currentTarget.open)}
      >
        <!-- The machine opens it: the platform tells of it a task later. -->
        <!-- svelte-ignore a11y_no_noninteractive_element_interactions -->
        <summary
          class="summary"
          onclick={(event) => {
            event.preventDefault();
            filters.machine.setMoreOpen(!more.open);
          }}>{root.messages.moreFilters}</summary
        >
        {#each more.controls as control (control.id)}
          <FilterControl {control} filters={filters.machine} />
        {/each}
      </details>
    {/if}
  </fieldset>
  {#if refusals.length > 0}
    <div class="ds data-views-filters-link-refusals">
      <p id={uid} class="label">{root.messages.linkRefusals}</p>
      <ul class="list" aria-labelledby={uid}>
        {#each refusals as { id: refusalId, text, clear } (refusalId)}
          <li>
            <span class="reason">{text}</span>
            {#if clear !== null}
              <FilterAction action={clear} filters={filters.machine} class="clear" />
            {/if}
          </li>
        {/each}
      </ul>
    </div>
  {/if}
  {#if hidden !== null}
    <HiddenFields fields={hidden} />
    <button type="submit" class="ds button submit"
      >{root.messages.submitFilters}</button
    >
  {/if}
</form>
