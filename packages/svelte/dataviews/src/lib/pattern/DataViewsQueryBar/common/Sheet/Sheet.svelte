<script lang="ts">
  import {
    createQueryBarSheet,
    type QueryBar,
    type Announcer as SheetAnnouncer,
  } from "@canonical/dataviews-core/bindings";
  import { untrack } from "svelte";
  import { Announcer } from "../../../../common/Announcer/index.js";
  import { Button } from "../../../../common/Button/index.js";
  import { runInvokerFallback } from "../../../../common/Invoker/index.js";
  import {
    reportFocus,
    useFocusHandoff,
    useFocusRequest,
  } from "../../../../focus/index.js";
  import { QueryChips } from "../../../../group/QueryChips/index.js";
  import { useMachine } from "../../../../reactivity/index.js";
  import rootContext from "../../../../scope/rootContext.js";
  import type { DataViewsRoot } from "../../../../scope/types.js";
  import { DataViewsFilters } from "../../../DataViewsFilters/index.js";
  import { AddFilterWalk } from "./common/AddFilterWalk/index.js";
  import { SheetChip } from "./common/SheetChip/index.js";
  import "@canonical/styles-dataviews/pattern/DataViews/common/controls/DataViewsQueryBar/common/Sheet/styles.css";
  import "@canonical/styles-dataviews/pattern/DataViews/common/controls/DataViewsQueryBar/common/Sheet/pageScrollLock.css";

  let {
    id,
    bar,
    scope,
    region,
    linked,
    open = $bindable(),
  }: {
    /** The dialog's id, which the summary button names. */
    id: string;
    /** The bar's machine: the clauses that apply, and what removes one. */
    bar: QueryBar;
    /** The root's value, speaking through the sheet's region while it shows. */
    scope: DataViewsRoot;
    /** The sheet's own announcer, which keeps the latest words only. */
    region: SheetAnnouncer;
    /** Whether an address can say a filter, as the page before scripts needs. */
    linked: boolean;
    /** Whether the dialog is open; bindable. */
    open: boolean;
  } = $props();

  const titleId = $props.id();
  const formId = `${titleId}-filters`;
  // Every part inside speaks through the sheet's region while it is open:
  // the filters form reads this in place of the root's own value. The scope
  // is one object for the bar's life, whose members are read as they change.
  // svelte-ignore state_referenced_locally
  rootContext[1](scope);
  const { messages, names } = $derived(scope);
  let dialogRef = $state<HTMLDialogElement>();
  // Before the machine is held: observing it takes the links away, and the
  // focus on one is noted first. The footer's controls, drawn anew once
  // scripts run, carry no id of the machine's.
  useFocusHandoff(
    () => dialogRef,
    () => scope.scripted,
    {
      ".footer > a": ".footer > .tertiary",
      ".footer > .results": ".footer > .results",
    },
  );
  // svelte-ignore state_referenced_locally
  const sheet = useMachine(createQueryBarSheet, scope, () => ({ bar }));
  const { clauses, clearHref, resultsLabel, filtersId } = $derived(sheet.state);

  useFocusRequest(() => dialogRef, sheet);

  // Starts the sheet's region while the dialog is open, and stops it as it
  // closes. It runs before any effect of a part inside, so what the filters
  // form says as it mounts is heard.
  $effect.pre(() => {
    if (!open) return;
    return untrack(region.observe);
  });
  // Reads, once, a dialog a reader opened before scripts ran: nothing heard
  // it open.
  $effect(() => {
    if (dialogRef?.open) open = true;
  });
  // Tells the machine each time the dialog opens or closes: while it is open
  // the sheet says the count each change brings, and closing drops the
  // filter being built.
  $effect(() => {
    const { setOpen } = sheet.machine;
    const isOpen = open;
    untrack(() => setOpen(isOpen));
  });

  // Before scripts, with an address: links, and the filters' GET form, which
  // the footer's submit button sends.
  const isBaseline = $derived(linked && !scope.scripted);
  const isBodyShown = $derived(open || !scope.scripted);
</script>

<!-- Focus on a control with no id of the machine's, as Close, is told too. -->
<dialog bind:this={dialogRef} {id} aria-labelledby={titleId} class="ds data-views-query-bar-sheet" data-control="sheet" onclose={() => { open = false; }} oncancel={(event) => { if (sheet.machine.cancel()) event.preventDefault(); }} {@attach reportFocus(() => sheet.machine)}>
  <!-- The modal surface, on the frame, so no rule for a modal's own box reaches the full-screen dialog. -->
  <div class="frame modal"><header class="header"><h2 id={titleId} class="title">{messages.filterSheet({ noun: names.noun })}</h2><Button commandfor={id} command="close" type="button" importance="tertiary" icon="close" aria-label={messages.closeFilters} onclick={runInvokerFallback} /></header>{#if isBodyShown}<div class="body">{#if clauses.length > 0}<QueryChips class="chips" label={messages.appliedFilters}>{#each clauses as clause (clause.id)}<SheetChip {clause} onremove={sheet.machine.remove} />{/each}</QueryChips>{/if}{#if scope.scripted}<AddFilterWalk sheet={sheet.machine} />{/if}{#if scope.scripted || linked}<DataViewsFilters id={formId} class="filters" data-control={filtersId} />{/if}</div><footer class="footer">{#if scope.scripted}<Button type="button" importance="tertiary" onclick={() => sheet.machine.clear()}>{messages.clearAllFilters}</Button>{:else if clearHref !== null}<!-- The tertiary button's own face, as the scripted route draws it. --><a class="ds button tertiary" href={clearHref}>{messages.clearAllFilters}</a>{/if}{#if isBaseline}<Button type="submit" form={formId} importance="primary" class="results">{messages.submitFilters}</Button>{:else}<Button commandfor={id} command="close" type="button" importance="primary" class="results" onclick={runInvokerFallback}>{resultsLabel}</Button>{/if}</footer>{/if}{#if scope.scripted && open}<Announcer announcer={region} atomic />{/if}</div>
</dialog>

<!-- @component
The query bar's narrow form: the full-screen sheet its summary button opens, a
native modal dialog labelled by its title. It lists the clauses that apply,
each removable, and holds the full filters form; its footer clears every
filter, keeping the search, and closes it on a button that reads the live
result count. Every control commits as it changes. While it is open, the
bar's announcements, and those of every part inside it, go to its own status
region, since the page behind it is inert.

Before scripts run, where an address can say a filter, each chip's remove
control is a link, "Clear all" a link to the query without its filters, and
the footer's button submits the filters' GET form. Once they run, the control
that takes over from a focused one takes its focus. Without an address the
chips are inert and no form is drawn; the dialog still opens and closes.
-->
