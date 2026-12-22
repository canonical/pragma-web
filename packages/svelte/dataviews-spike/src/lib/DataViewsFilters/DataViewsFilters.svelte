<script lang="ts">
  import type {
    FilterHandle,
    PredicateOperand,
  } from "@canonical/dataviews-core";
  import { Button } from "@canonical/svelte-ds-global";
  import HiddenFields from "../common/HiddenFields.svelte";
  import { getDataViewsRoot } from "../DataViews/context.js";
  import useDataViewsValue from "../reactivity/useDataViewsValue.svelte.js";
  import useDestination from "../reactivity/useDestination.svelte.js";
  import ChoicesFilter from "./ChoicesFilter.svelte";

  let {
    labels = {},
    control = "checkboxes",
  }: {
    labels?: Readonly<Record<string, string>>;
    control?: "checkboxes" | "field";
  } = $props();

  const root = getDataViewsRoot("DataViewsFilters");
  // Only a closed set the schema lists: the one control this spike draws.
  const definitions = $derived(
    root.provider.collection.schema.fields.filter(
      (definition) => definition.kind === "choices" && definition.options,
    ),
  );
  const facets = useDataViewsValue(() => root.provider.state, {
    select: ({ result }) => ("facets" in result ? result.facets : null),
  });
  const readCounts = (field: string): ReadonlyMap<string, string> => {
    const facet = facets.current?.[field];
    return new Map(
      facet?.kind === "values"
        ? facet.values.map(({ value, count }) => [
            String(value),
            "value" in count ? String(count.value) : "",
          ])
        : [],
    );
  };
  // The controls submit their own filters, from the first page; a filter no
  // control here draws is carried.
  const drawn = $derived(new Set(definitions.map(({ field }) => field)));
  const destination = useDestination(
    () => root.provider,
    ({ slice, window }) => ({
      slice: {
        ...slice,
        filter: slice.filter.filter(({ field }) => !drawn.has(field)),
      },
      window: { ...window, page: 1, cursor: null },
    }),
  );
</script>

<form
  method="get"
  class="ds data-views-filters"
  onsubmit={(event) => event.preventDefault()}
>
  {#each definitions as definition (definition.field)}
    <ChoicesFilter
      field={definition.field}
      label={labels[definition.field] ?? definition.field}
      options={((definition as { options: readonly unknown[] }).options).map(String)}
      counts={readCounts(definition.field)}
      handle={(root.filters as Record<string, Record<string, FilterHandle<ReadonlySet<PredicateOperand>>>>)[definition.field]?.["isAny"] as FilterHandle<ReadonlySet<PredicateOperand>>}
      {control}
    />
  {/each}
  <HiddenFields spelled={destination.current} omit={["page"]} />
  <Button type="submit" class="submit">{root.messages.submitFilters}</Button>
</form>
