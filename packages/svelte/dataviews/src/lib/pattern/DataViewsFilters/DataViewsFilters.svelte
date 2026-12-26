<script lang="ts">
  import {
    createFilters,
    type FiltersConfig,
  } from "@canonical/dataviews-core/bindings";
  import { untrack } from "svelte";
  import type { Attachment } from "svelte/attachments";
  import { Button } from "../../common/Button/index.js";
  import { HiddenFields } from "../../common/HiddenFields/index.js";
  import {
    reportFocus,
    useFocusHandoff,
    useFocusRequest,
  } from "../../focus/index.js";
  import { followReset, useMachine } from "../../reactivity/index.js";
  import getRoot from "../../scope/getRoot.js";
  import { FilterControl } from "./common/FilterControl/index.js";
  import { LinkRefusals } from "./common/LinkRefusals/index.js";
  import type { DataViewsFiltersProps } from "./types.js";
  import "@canonical/styles-dataviews/pattern/DataViews/common/controls/DataViewsFilters/styles.css";

  const {
    label,
    primary,
    class: className,
    ...rest
  }: DataViewsFiltersProps = $props();

  const root = getRoot("DataViewsFilters");
  let formRef = $state<HTMLFormElement>();
  // Before the machine is held: observing it takes the links away, and the
  // focus on one is noted first.
  useFocusHandoff(
    () => formRef,
    () => root.scripted,
  );
  /** Whether "More filters" was open as last drawn. */
  let wasOpen = false;
  const filters = useMachine(
    (context, config: FiltersConfig) => {
      const machine = createFilters(context, config);
      // Open under another provider before it is drawn: closed for a moment,
      // the platform would tell of a toggle, and close it.
      if (wasOpen) machine.setMoreOpen(true);
      return machine;
    },
    root,
    // The records are the root's, which observes them: the form shares them
    // with the application's own controls.
    () => ({ inputs: root.inputs, primary }),
  );
  const { groupId, controls, more, refusals, hidden } = $derived(filters.state);

  useFocusRequest(() => formRef, filters);

  // Remembers, after each drawing, whether "More filters" stands open, for
  // the machine another provider brings.
  $effect(() => {
    wasOpen = more?.open === true;
  });

  /**
   * Clear every filter in one step, and what is typed and does not apply, as
   * the form's reset empties its controls. Focus stays where it is.
   */
  const clear = (): void => {
    root.provider.store.query.clear(["filter"]);
    for (const { state, clear } of Object.values(root.inputs.handles).flatMap(
      (operators) => Object.values(operators),
    )) {
      if (state.get().feedback.status !== "none") clear();
    }
  };

  /**
   * Keep the disclosure as the machine says. The machine never opens it on a
   * server, so the markup says nothing of it, and one a reader opened before
   * scripts ran is told to the machine in place of being closed.
   */
  const followOpen: Attachment<HTMLDetailsElement> = (details) => {
    if (details.open) untrack(() => filters.machine.setMoreOpen(true));
    // Opens and closes the disclosure each time the machine's state does.
    $effect(() => {
      details.open = more?.open === true;
    });
  };
</script>

<form {...rest} bind:this={formRef} method={hidden === null ? undefined : "get"} class={["ds data-views-filters", hidden === null && "scripted", className]} onsubmit={(event) => { event.preventDefault(); filters.machine.submit(); }}>
  <!-- Focusable from code, never by Tab: where focus goes when a control that had it leaves, or is disabled. -->
  <fieldset class="group" tabindex="-1" data-control={groupId} {@attach reportFocus(() => filters.machine, { atOnce: true })} {@attach followReset(clear)}><legend class="legend">{label ?? root.messages.filters}</legend>{#each controls as control (control.id)}<FilterControl {control} filters={filters.machine} />{/each}{#if more !== null}<details class="more" ontoggle={({ currentTarget }) => filters.machine.setMoreOpen(currentTarget.open)} {@attach followOpen}>
      <!-- The machine opens it, and places the controls at once: the platform tells of a toggle only in a later task. -->
      <!-- svelte-ignore a11y_no_noninteractive_element_interactions -->
      <summary class="summary" onclick={(event) => { event.preventDefault(); filters.machine.setMoreOpen(!more.open); }}>{root.messages.moreFilters}</summary>{#each more.controls as control (control.id)}<FilterControl {control} filters={filters.machine} />{/each}</details>{/if}</fieldset>{#if refusals.length > 0}<LinkRefusals {refusals} filters={filters.machine} />{/if}{#if hidden !== null}<HiddenFields fields={hidden} /><Button type="submit" importance="secondary" class="submit">{root.messages.submitFilters}</Button>{/if}</form>

<!-- @component
The collection's query-editing controls, offered as the provider's schema and
source allow: one for each field and operator the source can filter by. They
are a GET form before scripts run, and apply each edit after; where no
address can say a filter, the form waits for scripts. Its reset clears every
filter in one step. The rest of the props reach the form.

`import { DataViewsFilters } from "@canonical/dataviews-svelte";`

@throws Outside a root, and for a `primary` field the collection lacks.

@implements ds:apps.subcomponent.data_views-filters

@experimental Pre-release: the whole surface is still settling, and this
name may change or move.
-->
