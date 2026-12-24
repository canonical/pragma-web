<script lang="ts">
  import { RadioInput } from "@canonical/svelte-ds-global-form";
  import getRoot from "../../../../../../scope/getRoot.js";
  import type { PanelFilter, QuickFilterCommands } from "../../types.js";
  import "@canonical/styles-dataviews/pattern/DataViews/common/controls/DataViewsQueryBar/common/QuickFilter/common/PresencePanel/styles.css";

  const {
    filter,
    filters,
  }: {
    filter: PanelFilter<"presence">;
    filters: QuickFilterCommands;
  } = $props();

  const baseId = $props.id();
  const root = getRoot("DataViewsQueryBar");
</script>

<!-- Radios group by their name: without the address's, a name of the panel's own, once scripts run, so the arrow keys move within the group. Only the checked radio then takes Tab, so opening the panel lands on it; before, the browser roves the named group itself. -->
{#if filter.emptyText !== null}<p class="ds data-views-quick-filter-presence">{filter.emptyText}</p>{:else}<fieldset class="ds data-views-quick-filter-presence"><legend class="legend">{filter.label}</legend>{#each filter.choices as { id, label, current, name, value } (id)}<label for="{baseId}-{id}" class="option"><RadioInput id="{baseId}-{id}" data-control={id} name={name ?? (root.scripted ? baseId : undefined)} value={name === null ? undefined : value} checked={current} tabindex={root.scripted && !current ? -1 : undefined} onchange={() => filters.choose(id)} />{label}</label>{/each}</fieldset>{/if}

<!-- @component
A presence's panel: a group of three radios, any record, records that hold a
value, and records that hold none. Choosing one commits it at once; "Any"
removes the field's presence clause. The arrow keys move within the group
natively, choosing each radio they reach.
-->
