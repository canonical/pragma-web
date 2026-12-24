<script lang="ts">
  import type { FiltersState } from "@canonical/dataviews-core/bindings";
  import getRoot from "../../../../scope/getRoot.js";
  import { FilterAction } from "../FilterAction/index.js";
  import type { FilterCommands } from "../types.js";
  import "@canonical/styles-dataviews/pattern/DataViews/common/controls/DataViewsFilters/common/LinkRefusals/styles.css";

  const {
    refusals,
    filters,
  }: {
    refusals: FiltersState["refusals"];
    filters: Pick<FilterCommands, "choose">;
  } = $props();

  const labelId = $props.id();
  const root = getRoot("DataViewsFilters");
</script>

<div class="ds data-views-filters-link-refusals"><p id={labelId} class="label">{root.messages.linkRefusals}</p><ul class="list" aria-labelledby={labelId}>{#each refusals as { id, text, clear } (id)}<li><span class="reason">{text}</span>{#if clear !== null}<FilterAction action={clear} onchoose={filters.choose} class="clear" />{/if}</li>{/each}</ul></div>

<!-- @component
What a followed link asked for and did not get, each with its reason and,
where it holds the query back, its Clear. The list is named by its label.

@implements ds:apps.subcomponent.data_views_filters-link_refusals
-->
