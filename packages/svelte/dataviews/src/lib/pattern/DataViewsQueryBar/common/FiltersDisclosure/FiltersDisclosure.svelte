<script lang="ts">
  import getRoot from "../../../../scope/getRoot.js";
  import { DataViewsFilters } from "../../../DataViewsFilters/index.js";
  import "@canonical/styles-dataviews/pattern/DataViews/common/controls/DataViewsQueryBar/common/FiltersDisclosure/styles.css";

  const {
    applied,
  }: {
    /** How many filters apply, which the summary counts. */
    applied: number;
  } = $props();

  const root = getRoot("DataViewsQueryBar");
</script>

<details class="ds data-views-query-bar-filters-disclosure filters"><summary class="summary">{root.messages.filtersDisclosure({ applied })}</summary><DataViewsFilters /></details>

<!-- @component
The full filters form beside the bar before scripts run, in a native
disclosure whose summary counts the filters that apply. Its submit button
sends every filter with the search text, so the search stays.
-->
