<script
  lang="ts"
  generics="TFields extends readonly SchemaFieldDefinition[], TRow extends object = RowRecord"
>
  import type {
    RowRecord,
    SchemaFieldDefinition,
  } from "@canonical/dataviews-core";
  import {
    QUERY_KEYS,
    readPagination,
    watchDestinations,
  } from "@canonical/dataviews-core/bindings";
  import { SelectInput } from "@canonical/svelte-ds-global-form";
  import { Button } from "../../common/Button/index.js";
  import { useFocusHandoff } from "../../focus/index.js";
  import { readChannel } from "../../reactivity/index.js";
  import usePartScope from "../../scope/usePartScope.svelte.js";
  import { PageControl } from "./common/PageControl/index.js";
  import type { DataViewsPaginationProps } from "./types.js";
  import "@canonical/styles-dataviews/subcomponent/PaginationBar/styles.css";

  const {
    provider,
    messages,
    labels,
    label,
    sizes,
    class: className,
    ...rest
  }: DataViewsPaginationProps<TFields, TRow> = $props();

  const baseId = $props.id();
  const sizeId = `${baseId}-size`;
  const totalId = `${baseId}-total`;
  const scope = usePartScope("DataViewsPagination", () => ({
    provider,
    messages,
    labels,
  }));

  /** The ways to another page, in drawn order, each with its icon. */
  const MOVES = [
    { name: "first", icon: "skip-to-start" },
    { name: "previous", icon: "chevron-left" },
    { name: "next", icon: "chevron-right" },
    { name: "last", icon: "skip-to-end" },
  ] as const;

  const listOptions = (values: readonly number[]) =>
    values.map((value) => ({ value: String(value), label: String(value) }));

  const { query: group, result } = $derived(scope.provider.store);
  const destinations = $derived(watchDestinations(scope.provider));
  // What the core reads the bar from: read again when the query, the result,
  // the open view or the address's other parameters move.
  const view = $derived.by(() => {
    readChannel(group.state);
    readChannel(result.state);
    readChannel(destinations);
    return readPagination(scope, sizes);
  });
  // The GET forms need an address to lead to; without one, scripts alone page.
  const linked = $derived(view.forms !== null);

  let navRef = $state<HTMLElement>();
  // The stylesheet hides each form's submit once scripts run: its focus goes
  // to the select it submits.
  useFocusHandoff(
    () => navRef,
    () => scope.scripted,
    {
      ".page-size > .submit": ".page-size select",
      ".page > .submit": ".page select",
    },
  );
  /** The control last focused among the ways to another page. */
  let focused: HTMLElement | null = null;
  /** Notes a way focused since before scripts ran, which no event tells of. */
  const noteFocused = (navigation: HTMLElement): void => {
    const tree = navigation.getRootNode() as Partial<DocumentOrShadowRoot>;
    const control = tree.activeElement ?? null;
    if (navigation.contains(control)) focused = control as HTMLElement;
  };
  // Forgets the control once the focus left it for good. A browser reports
  // the loss while it removes the element holding the focus, before the
  // element is gone: where the focus went to nothing, the control is forgotten
  // only if the drawing under way left it standing.
  const release = (event: FocusEvent) => {
    const control = event.target as HTMLElement;
    if (event.relatedTarget !== null) {
      focused = null;
      return;
    }
    queueMicrotask(() => {
      if (focused !== control || !control.isConnected) return;
      if (!control.matches(":disabled")) focused = null;
    });
  };
  // Hands the focus to the page select after a drawing that disabled or
  // removed the control holding it: a reader on "Next page" as the last page
  // arrives is not left on nothing.
  $effect(() => {
    void view;
    const control = focused;
    if (control === null) return;
    if (control.isConnected && !control.matches(":disabled")) return;
    focused = null;
    navRef?.querySelector<HTMLSelectElement>(".paging select")?.focus();
  });
</script>

{#snippet hidden(fields: NonNullable<typeof view.forms>["page"] | undefined)}{#each fields ?? [] as field (field.key)}<input type="hidden" name={field.name} value={field.value} />{/each}{/snippet}

<!-- Each select is bound, so a page or a size chosen before scripts started is applied. -->
<nav {...rest} bind:this={navRef} aria-label={label ?? scope.messages.pagination} class={["ds data-table-pagination-bar dense", className]} data-hydrated={scope.scripted ? "" : undefined}>
  <div class="sizing">
    <!-- A new page size is a new window: the old page number counted rows of another size, so the page is left to default. -->
    <form method={linked ? "get" : undefined} class={linked ? "page-size" : "page-size scripted"} onsubmit={(event) => event.preventDefault()}><label for={sizeId}>{scope.messages.rowsPerPage({ noun: scope.names.noun })}</label><SelectInput id={sizeId} name={linked ? QUERY_KEYS.size : undefined} bind:value={() => String(view.size), (size) => { group.navigateWindow({ page: 1, size: Number(size), cursor: null }); }} options={listOptions(view.sizeOptions)} />{@render hidden(view.forms?.size)}{#if linked}<Button type="submit" importance="secondary" class="submit">{scope.messages.submitPageSize}</Button>{/if}</form>
    <!-- The status is empty, with no text at all, until there is something to say. -->
    <span class="divider"></span><span role="status" class="summary">{#if view.summary !== ""}{view.summary}{/if}</span>
  </div>
  <div class="paging">
    <form method={linked ? "get" : undefined} class={linked ? "page" : "page scripted"} onsubmit={(event) => event.preventDefault()}><SelectInput name={linked ? QUERY_KEYS.page : undefined} aria-label={scope.messages.page} aria-describedby={view.pageCountLabel === null ? undefined : totalId} bind:value={() => String(view.page), (page) => { group.navigateWindow({ page: Number(page), cursor: null }); }} options={listOptions(view.pageOptions)} />{#if view.pageCountLabel !== null}<span id={totalId} class="total">{view.pageCountLabel}</span>{/if}{@render hidden(view.forms?.page)}{#if linked}<Button type="submit" importance="secondary" class="submit">{scope.messages.submitPage}</Button>{/if}</form>
    <span class="divider"></span>
    <div class="navigation" onfocusin={(event) => { focused = event.target as HTMLElement; }} onfocusout={release} {@attach noteFocused}>{#each MOVES as { name, icon } (name)}<PageControl {icon} class={name} label={view.moves[name].label} destination={view.moves[name].href} reachable={view.moves[name].reachable} onnavigate={() => group.navigateWindow(view.moves[name].window)} />{/each}</div>
  </div>
</nav>

<!-- @component
The pagination bar is anchored to the bottom of the view and lets users move
between pages of records. It supports offset and keyset pagination, chosen by
the backend's pagination model, with shared controls that differ in what they
expose. Use it for machine inventories, order lists and logs too large to
load at once.

It reads the enclosing root, or the `provider` it is given, with its own
words then. It shows the page size, which rows are on screen out of how many,
and the way to every page the collection can reach: a link or a GET form
before scripts run, moving the window in place after. A focused control that
becomes unavailable hands the focus to the page select, and a form's submit,
hidden once scripts run, to the select it submits. The design system's
keyset variant is the core's `cursor` pagination kind. The rest of the props
reach its `nav`.

`import { DataViewsPagination } from "@canonical/dataviews-svelte";`

@throws With neither a provider nor a root, or over a provider
`createDataViewsProvider` did not build.

@implements ds:apps.subcomponent.data_table-pagination_bar

@experimental Pre-release: the whole surface is still settling, and this
name may change or move.
-->
