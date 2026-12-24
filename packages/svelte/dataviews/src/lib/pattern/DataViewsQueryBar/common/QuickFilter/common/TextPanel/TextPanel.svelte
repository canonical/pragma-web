<script lang="ts">
  import type { PanelFilter, QuickFilterCommands } from "../../types.js";
  import { TypedInput } from "../TypedInput/index.js";
  import "@canonical/styles-dataviews/pattern/DataViews/common/controls/DataViewsQueryBar/common/QuickFilter/common/TextPanel/styles.css";

  const {
    filter,
    filters,
  }: {
    filter: PanelFilter<"number" | "date" | "text">;
    filters: QuickFilterCommands;
  } = $props();
</script>

<div class="ds data-views-quick-filter-text">{#each filter.inputs as input (input.id)}<TypedInput kind={filter.kind} {input} {filters} />{/each}</div>

<!-- @component
A text's panel: one input for each operator the source offers on the field,
each named by the field and the operator, and each committing on Enter or on
leaving it.
-->
