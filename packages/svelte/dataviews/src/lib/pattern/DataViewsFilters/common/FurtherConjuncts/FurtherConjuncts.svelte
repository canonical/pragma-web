<script lang="ts">
  import type { FiltersControl } from "@canonical/dataviews-core/bindings";
  import { FilterAction } from "../FilterAction/index.js";
  import type { FilterCommands } from "../types.js";
  import "@canonical/styles-dataviews/pattern/DataViews/common/controls/DataViewsFilters/common/FurtherConjuncts/common/FurtherConjunct/styles.css";

  const {
    conjuncts,
    filters,
  }: {
    /** The conjuncts at a filter's address beyond the one its control edits. */
    conjuncts: FiltersControl["further"];
    filters: Pick<FilterCommands, "choose">;
  } = $props();
</script>

<ul class="ds data-views-filters-further-conjuncts">{#each conjuncts as { id, label, name, values, clear } (id)}<li class="ds data-views-filters-further-conjunct"><span class="conjunct">{label}</span>{#if name !== null}{#each values as value (value)}<input type="hidden" {name} {value} />{/each}{/if}<FilterAction action={clear} onchoose={filters.choose} class="clear" /></li>{/each}</ul>

<!-- @component
The conjuncts at a filter's address beyond the one its control edits: a
read-only row each, with what a GET form submits for it and a Clear that
removes it alone.

@implements ds:apps.subcomponent.data_views_filters-further_conjuncts
-->
