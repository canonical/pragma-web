<script lang="ts">
  import type { ResultWindow } from "@canonical/dataviews-core";
  import {
    QUERY_KEYS,
    readProviderHost,
    resolvePagination,
  } from "@canonical/dataviews-core/bindings";
  import { Button } from "@canonical/svelte-ds-global";
  import { SelectInput } from "@canonical/svelte-ds-global-form";
  import HiddenFields from "../common/HiddenFields.svelte";
  import { getDataViewsRoot } from "../DataViews/context.js";
  import useDataViewsValue from "../reactivity/useDataViewsValue.svelte.js";
  import useDestination from "../reactivity/useDestination.svelte.js";
  import PageControl from "./PageControl.svelte";

  let { sizes = [10, 25, 50] }: { sizes?: readonly number[] } = $props();

  const uid = $props.id();
  const root = getDataViewsRoot("DataViewsPagination");
  const state = useDataViewsValue(() => root.provider.state);
  const facts = $derived(
    resolvePagination(
      state.current,
      root.provider.capabilities.pagination,
      sizes,
    ),
  );
  // Watched for the location's other parameters; the windows below respell it.
  const here = useDestination(
    () => root.provider,
    ({ slice, window }) => ({ slice, window: { ...window, cursor: null } }),
  );
  const spell = (moved: Partial<ResultWindow>): string | null => {
    if (here.current === null) return null;
    const { slice, window } = state.current;
    return String(
      readProviderHost(root.provider).spellQuery({
        slice,
        window: { ...window, ...moved },
      }),
    );
  };
  const go = (page: number, cursor: string | null) => () => {
    root.provider.navigateWindow({ page, cursor });
  };
  const listed = $derived(facts.pages ?? facts.page);
  const pageOptions = $derived(
    Array.from({ length: Math.max(listed, facts.page) }, (_, at) => ({
      value: String(at + 1),
      label: String(at + 1),
    })),
  );
  const sizeOptions = $derived(
    facts.sizes.map((size) => ({ value: String(size), label: String(size) })),
  );
  const submit = (event: SubmitEvent) => event.preventDefault();
</script>

<nav
  class="ds data-table-pagination-bar dense"
  aria-label={root.messages.pagination}
  data-hydrated={root.hydrated ? "" : undefined}
>
  <div class="sizing">
    <form method="get" class="page-size" onsubmit={submit}>
      <label for={`${uid}-size`}>{root.messages.rowsPerPage}</label>
      <SelectInput
        id={`${uid}-size`}
        name={QUERY_KEYS.size}
        options={sizeOptions}
        bind:value={
          () => String(facts.size),
          (size) =>
            root.provider.navigateWindow({
              page: 1,
              size: Number(size),
              cursor: null,
            })
        }
      />
      <HiddenFields
        spelled={here.current}
        omit={[QUERY_KEYS.page, QUERY_KEYS.size, QUERY_KEYS.cursor]}
      />
      <Button type="submit" importance="secondary" class="submit"
        >{root.messages.submitPageSize}</Button
      >
    </form>
    <span class="divider"></span>
    <span role="status" class="summary"
      >{facts.shown === null
        ? ""
        : root.messages.rowsShown({
            first: (facts.page - 1) * facts.size + 1,
            shown: facts.shown,
            total: facts.total,
          })}</span
    >
  </div>
  <div class="paging">
    <form method="get" class="page" onsubmit={submit}>
      <SelectInput
        id={`${uid}-page`}
        name={QUERY_KEYS.page}
        aria-label={root.messages.page}
        options={pageOptions}
        bind:value={
          () => String(facts.page), (page) => go(Number(page), null)()
        }
      />
      {#if facts.pages !== null}
        <span class="total">{root.messages.pageCount(facts.pages)}</span>
      {/if}
      <HiddenFields spelled={here.current} omit={[QUERY_KEYS.page]} />
      <Button type="submit" importance="secondary" class="submit"
        >{root.messages.submitPage}</Button
      >
    </form>
    <span class="divider"></span>
    <div class="navigation">
      <PageControl
        icon="skip-to-start"
        class="first"
        label={root.messages.goToFirstPage}
        destination={spell({ page: 1, cursor: null })}
        reachable={facts.page > 1}
        onnavigate={go(1, null)}
      />
      <PageControl
        icon="chevron-left"
        class="previous"
        label={root.messages.goToPreviousPage}
        destination={spell({ page: facts.back, cursor: facts.backCursor })}
        reachable={facts.page > 1}
        onnavigate={go(facts.back, facts.backCursor)}
      />
      <PageControl
        icon="chevron-right"
        class="next"
        label={root.messages.goToNextPage}
        destination={spell({ page: facts.page + 1, cursor: facts.nextCursor })}
        reachable={facts.hasNext}
        onnavigate={go(facts.page + 1, facts.nextCursor)}
      />
      <PageControl
        icon="skip-to-end"
        class="last"
        label={root.messages.goToLastPage}
        destination={spell({ page: listed, cursor: null })}
        reachable={facts.pages !== null && facts.page !== facts.pages}
        onnavigate={go(listed, null)}
      />
    </div>
  </div>
</nav>
