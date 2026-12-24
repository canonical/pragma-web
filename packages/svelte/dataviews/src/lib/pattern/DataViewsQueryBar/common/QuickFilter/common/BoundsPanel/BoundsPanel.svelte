<script lang="ts">
  import type { PanelFilter, QuickFilterCommands } from "../../types.js";
  import { TypedInput } from "../TypedInput/index.js";
  import "@canonical/styles-dataviews/pattern/DataViews/common/controls/DataViewsQueryBar/common/QuickFilter/common/BoundsPanel/styles.css";

  const {
    filter,
    filters,
  }: {
    filter: PanelFilter<"number" | "date" | "text">;
    filters: QuickFilterCommands;
  } = $props();

  const hintId = $props.id();
</script>

<div class="ds data-views-quick-filter-bounds">{#if filter.hint !== null}<p id={hintId} class="hint">{filter.hint}</p>{/if}{#each filter.inputs as input (input.id)}<TypedInput kind={filter.kind} {input} hintId={filter.hint === null ? undefined : hintId} {filters} />{/each}</div>

<!-- @component
A number's or a date's panel: an input for the lower bound and one for the
upper, where the source offers each, committing on Enter or on leaving it. A
number is typed in any of its display units, which a hint names for both.
-->
