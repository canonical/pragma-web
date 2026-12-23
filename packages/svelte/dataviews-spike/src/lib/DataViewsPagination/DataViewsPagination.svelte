<script lang="ts">
  import {
    type PaginationView,
    QUERY_KEYS,
    readPagination,
  } from "@canonical/dataviews-core/bindings";
  import HiddenFields from "../common/HiddenFields.svelte";
  import { getRoot } from "../DataViews/context.js";
  import rescueFocus from "../focus/rescueFocus.js";
  import useSpelled from "../reactivity/useSpelled.svelte.js";
  import PageControl from "./PageControl.svelte";

  let {
    sizes,
    label,
  }: { sizes?: readonly number[] | undefined; label?: string | undefined } =
    $props();

  const uid = $props.id();
  const root = getRoot();
  const spelled = useSpelled(root, () => readPagination(root, sizes));
  const view = $derived(spelled.current);
  const { navigateWindow } = $derived(root.provider.store.query);
  const forms = $derived(view.forms);
  const method = $derived(forms === null ? undefined : "get");
  const submit = (event: SubmitEvent) => event.preventDefault();

  const MOVES = [
    { name: "first", icon: "skip-to-start" },
    { name: "previous", icon: "chevron-left" },
    { name: "next", icon: "chevron-right" },
    { name: "last", icon: "skip-to-end" },
  ] as const satisfies readonly {
    readonly name: keyof PaginationView["moves"];
    readonly icon: string;
  }[];
  let pageSelect: HTMLSelectElement;
</script>

<nav
  class="ds data-table-pagination-bar dense"
  aria-label={label ?? root.messages.pagination}
  data-hydrated={root.hydrated ? "" : undefined}
>
  <div class="sizing">
    <form {method} class="page-size" onsubmit={submit}>
      <label for="{uid}-size"
        >{root.messages.rowsPerPage({ noun: root.names.noun })}</label
      >
      <select
        id="{uid}-size"
        name={forms ? QUERY_KEYS.size : undefined}
        bind:value={
          () => view.size,
          (size) => navigateWindow({ page: 1, size, cursor: null })
        }
      >
        {#each view.sizeOptions as size (size)}
          <option value={size}>{size}</option>
        {/each}
      </select>
      {#if forms}
        <HiddenFields fields={forms.size} />
        <button type="submit" class="submit"
          >{root.messages.submitPageSize}</button
        >
      {/if}
    </form>
    <span role="status" class="summary">{view.summary}</span>
  </div>
  <div class="paging">
    <form {method} class="page" onsubmit={submit}>
      <select
        bind:this={pageSelect}
        name={forms ? QUERY_KEYS.page : undefined}
        aria-label={root.messages.page}
        aria-describedby={view.pageCountLabel === null
          ? undefined
          : `${uid}-total`}
        bind:value={
          () => view.page, (page) => navigateWindow({ page, cursor: null })
        }
      >
        {#each view.pageOptions as page (page)}
          <option value={page}>{page}</option>
        {/each}
      </select>
      {#if view.pageCountLabel !== null}
        <span id="{uid}-total" class="total">{view.pageCountLabel}</span>
      {/if}
      {#if forms}
        <HiddenFields fields={forms.page} />
        <button type="submit" class="submit">{root.messages.submitPage}</button>
      {/if}
    </form>
    <div class="navigation" {@attach rescueFocus(() => pageSelect)}>
      {#each MOVES as { name, icon } (name)}
        {@const { window, ...move } = view.moves[name]}
        <PageControl
          {...move}
          {icon}
          class={name}
          onnavigate={() => navigateWindow(window)}
        />
      {/each}
    </div>
  </div>
</nav>
