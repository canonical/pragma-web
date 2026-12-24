<script lang="ts">
  import getRoot from "../../../../scope/getRoot.js";
  import type { ControlOf, FilterCommands } from "../types.js";
  import "@canonical/styles-dataviews/pattern/DataViews/common/controls/DataViewsFilters/common/PresenceFilter/styles.css";

  const {
    control,
    filters,
  }: {
    control: ControlOf<"presence">;
    filters: FilterCommands;
  } = $props();

  const baseId = $props.id();
  const root = getRoot("DataViewsFilters");
  // Radios group by their name, so without an address they take one of their
  // own once scripts run; before, nothing may be submitted.
  const name = $derived(control.name ?? (root.scripted ? baseId : undefined));
</script>

<fieldset class="ds data-views-filters-presence"><legend class="legend">{control.label}</legend>{#each control.choices as { id, label, value, checked, disabled, count }, place (id)}<div class="option"><label><input type="radio" {name} {value} {checked} {disabled} aria-describedby={count === null ? undefined : `${baseId}-count-${place}`} data-control={id} onchange={() => filters.choose(id)} />{label}</label>{#if count !== null}<span id="{baseId}-count-{place}" class="count">{count}</span>{/if}</div>{/each}</fieldset>

<!-- @component
One presence filter: a group of three radios, any record, records that hold a
value, and records that hold none. The arrow keys move within it natively,
choosing each radio they reach.

@implements ds:apps.subcomponent.data_views_filters-presence_filter
-->
