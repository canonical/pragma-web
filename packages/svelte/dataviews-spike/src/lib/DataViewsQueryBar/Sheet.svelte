<script lang="ts">
  import {
    type Announcer as AnnouncerChannel,
    createOutcome,
    type QueryBar,
    type QueryBarState,
    readAnswerCount,
  } from "@canonical/dataviews-core/bindings";
  import { tick, untrack } from "svelte";
  import Icon from "../common/Icon.svelte";
  import Announcer from "../DataViews/Announcer.svelte";
  import { type DataViewsRoot, setRoot } from "../DataViews/context.js";
  import DataViewsFilters from "../DataViewsFilters/DataViewsFilters.svelte";
  import readChannel from "../reactivity/readChannel.js";
  import AddFilterWalk from "./AddFilterWalk.svelte";

  let {
    id,
    root: speaking,
    region,
    bar,
    view,
    isLinked,
    isOpen = $bindable(),
  }: {
    id: string;
    /** The root's value, speaking through the sheet's own region. */
    root: DataViewsRoot;
    region: AnnouncerChannel;
    bar: QueryBar;
    view: QueryBarState;
    /** Whether the filters submit and lead anywhere without scripts. */
    isLinked: boolean;
    isOpen: boolean;
  } = $props();

  const uid = $props.id();
  // Every part inside speaks where a modal dialog can be heard.
  const root = untrack(() => speaking);
  setRoot(root);
  const { messages, names } = $derived(root);
  const { query, result } = $derived(root.provider.store);
  const count = $derived(
    readAnswerCount(readChannel(result.state)) ?? { kind: "unknown" as const },
  );
  let dialog: HTMLDialogElement;
  let body = $state<HTMLElement>();
  const isBodyShown = $derived(isOpen || !root.hydrated);

  // A reader may open it before scripts run.
  $effect(() => {
    if (dialog.open) isOpen = true;
  });

  const outcome = $derived(
    createOutcome(result.state, (text) => root.announcer.announce(text)),
  );
  $effect(() => {
    const { settle, drop } = outcome;
    const stop = result.state.subscribe(settle);
    return () => {
      stop();
      drop();
    };
  });
  // What the sheet itself changes says its own outcome; what the filters
  // inside change says the count they bring.
  let isOwn = false;
  const own = <TAnswer,>(write: () => TAnswer): TAnswer => {
    isOwn = true;
    try {
      return write();
    } finally {
      isOwn = false;
    }
  };
  $effect(() => {
    if (!isOpen || !root.hydrated) return;
    let { slice } = query.state.get();
    return query.state.subscribe(() => {
      const next = query.state.get().slice;
      if (next === slice) return;
      slice = next;
      if (isOwn) return;
      outcome.say((counted) =>
        messages.resultsUpdated({ count: counted, noun: names.noun }),
      );
    });
  });

  /** Focus a chip's remove control, else the first of the filters. */
  const focusAfter = async (
    find: (removes: readonly HTMLElement[]) => HTMLElement | undefined,
  ): Promise<void> => {
    await tick();
    if (!body) return;
    const remove = find([
      ...body.querySelectorAll<HTMLElement>(".chips .remove"),
    ]);
    const first = body.querySelector<HTMLElement>(
      ".filters :is(input:not([type=hidden]), select, button):enabled",
    );
    (remove ?? first)?.focus();
  };
  const remove = (clauseId: string): void => {
    const at = view.clauses.findIndex((clause) => clause.id === clauseId);
    const before = query.state.get();
    own(() => bar.remove(clauseId));
    // Refused, the clause stands, and the bar says why.
    if (query.state.get() === before) return;
    focusAfter((removes) => removes[at] ?? removes[at - 1]);
  };
  const clearAll = (): void => {
    const refusals = own(() => query.clear(["filter"]));
    if (refusals.length > 0) {
      const reasons = refusals.map(({ reason }) => reason);
      root.announcer.announce(
        messages.filterRefused({ reasons, retained: true }),
      );
      return;
    }
    outcome.say((counted) =>
      messages.filtersCleared({ count: counted, noun: names.noun }),
    );
    focusAfter(() => undefined);
  };
</script>

<dialog
  bind:this={dialog}
  {id}
  class="ds data-views-query-bar-sheet"
  aria-labelledby="{uid}-title"
  onclose={() => {
    isOpen = false;
  }}
>
  <div class="frame modal">
    <header class="header">
      <h2 id="{uid}-title" class="title">
        {messages.filterSheet({ noun: names.noun })}
      </h2>
      <button
        type="button"
        class="ds button icon-button tertiary"
        commandfor={id}
        command="close"
        aria-label={messages.closeFilters}><Icon icon="close" /></button
      >
    </header>
    {#if isBodyShown}
      <div bind:this={body} class="body">
        {#if view.clauses.length > 0}
          <!-- svelte-ignore a11y_no_redundant_roles -->
          <ul
            class="ds query-chips chips"
            role="list"
            aria-label={messages.appliedFilters}
          >
            {#each view.clauses as { id: clauseId, label, refusal, parts, removeLabel, removeHref } (clauseId)}
              <li>
                <span class={["ds query-chip", refusal !== null && "error"]}>
                  <span class="body" role="group" aria-label={label}>
                    {#each parts as { id: partId, shown, condition } (partId)}
                      <span
                        class="ds query-chip-segment"
                        data-condition={condition}
                        ><span class="text">{shown}</span></span
                      >
                    {/each}
                    {#if refusal !== null}
                      <span class="assistive">{refusal}</span>
                    {/if}
                  </span>
                  {#if root.hydrated}
                    <button
                      type="button"
                      class="remove"
                      data-clause={clauseId}
                      aria-label={removeLabel}
                      onclick={() => remove(clauseId)}
                      ><Icon icon="close" /></button
                    >
                  {:else if removeHref !== null}
                    <a class="remove" href={removeHref} aria-label={removeLabel}
                      ><Icon icon="close" /></a
                    >
                  {/if}
                </span>
              </li>
            {/each}
          </ul>
        {/if}
        {#if root.hydrated}
          <AddFilterWalk
            onadd={(predicate, clause) => {
              const refusals = own(() => query.addPredicate(predicate));
              if (refusals.length === 0) {
                outcome.say((counted) =>
                  messages.clauseAdded({
                    clause,
                    count: counted,
                    noun: names.noun,
                  }),
                );
              }
              return refusals;
            }}
            onadded={(added) =>
              focusAfter((removes) =>
                removes.find(({ dataset }) => dataset["clause"] === added),
              )}
          />
        {/if}
        {#if root.hydrated || isLinked}
          <div class="filters">
            <DataViewsFilters id="{uid}-form" />
          </div>
        {/if}
      </div>
      <footer class="footer">
        {#if root.hydrated}
          <button type="button" class="ds button tertiary" onclick={clearAll}
            >{messages.clearAllFilters}</button
          >
        {:else if view.clearFiltersHref !== null}
          <a class="ds button tertiary" href={view.clearFiltersHref}
            >{messages.clearAllFilters}</a
          >
        {/if}
        {#if isLinked && !root.hydrated}
          <button
            type="submit"
            form="{uid}-form"
            class="ds button primary results">{messages.submitFilters}</button
          >
        {:else}
          <button
            type="button"
            class="ds button primary results"
            commandfor={id}
            command="close">{messages.showResults({ count })}</button
          >
        {/if}
      </footer>
    {/if}
    {#if root.hydrated && isOpen}<Announcer announcer={region} />{/if}
  </div>
</dialog>
