<script lang="ts">
  import { RadioInput } from "@canonical/svelte-ds-global-form";
  import { adoptEdit } from "../../../../../../reactivity/index.js";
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

  type Choice = (typeof filter.choices)[number];
  /**
   * What binds one radio. A radio that lost its check to another tells of it
   * too, and a choice may be told again: only a checked radio that is not the
   * one standing chooses.
   */
  const bindChoice = (readChoice: () => Choice) =>
    adoptEdit<boolean, HTMLInputElement>(
      () => readChoice().current,
      (radio) => {
        const { id, current } = readChoice();
        if (radio.checked && !current) filters.choose(id);
      },
    );
</script>

<!-- Radios group by their name: without the address's, a name of the panel's own, once scripts run, so the arrow keys move within the group. Only the checked radio then takes Tab, so opening the panel lands on it; before, the browser roves the named group itself. -->
{#if filter.emptyText !== null}<p class="ds data-views-quick-filter-presence">{filter.emptyText}</p>{:else}<fieldset class="ds data-views-quick-filter-presence"><legend class="legend">{filter.label}</legend>{#each filter.choices as choice (choice.id)}{@const { id, label, current, name, value } = choice}{@const chosen = bindChoice(() => choice)}<label for="{baseId}-{id}" class="option"><RadioInput id="{baseId}-{id}" data-control={id} name={name ?? (root.scripted ? baseId : undefined)} value={name === null ? undefined : value} bind:checked={chosen.get, chosen.set} tabindex={root.scripted && !current ? -1 : undefined} {@attach chosen.attach} />{label}</label>{/each}</fieldset>{/if}

<!-- @component
A presence's panel: a group of three radios, any record, records that hold a
value, and records that hold none. Choosing one commits it at once; "Any"
removes the field's presence clause. The arrow keys move within the group
natively, choosing each radio they reach.
-->
