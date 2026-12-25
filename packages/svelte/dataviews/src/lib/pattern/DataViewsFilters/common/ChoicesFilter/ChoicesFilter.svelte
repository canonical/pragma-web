<script lang="ts">
  import { adoptEdit } from "../../../../reactivity/index.js";
  import { FilterAction } from "../FilterAction/index.js";
  import type { ControlOf, FilterCommands } from "../types.js";

  const {
    control,
    filters,
  }: {
    control: ControlOf<"choices">;
    filters: FilterCommands;
  } = $props();

  const baseId = $props.id();
</script>

<!-- Choosing an option turns it over, and a checkbox tells of more than a press: the reset of a form that holds it tells every one. Only one that no longer shows what applies chooses. -->
<fieldset class="ds data-views-filters-choices"><legend class="legend">{control.label}</legend>{#each control.options as { id, label, value, checked, disabled, count }, place (id)}{@const ticked = adoptEdit<boolean, HTMLInputElement>(() => checked, (_, isTicked) => { if (isTicked !== checked) filters.choose(id); })}<div class="option"><label><input type="checkbox" name={control.name ?? undefined} {value} bind:checked={ticked.get, ticked.set} {disabled} aria-describedby={count === null ? undefined : `${baseId}-count-${place}`} data-control={id} {@attach ticked.attach} />{label}</label>{#if count !== null}<span id="{baseId}-count-{place}" class="count">{count}</span>{/if}</div>{/each}{#if control.switch !== null}<FilterAction action={control.switch} onchoose={filters.choose} class="switch" />{/if}</fieldset>

<!-- @component
One closed-set filter: a checkbox for each option with its count, and the
switch that turns the set into the other.

@implements ds:apps.subcomponent.data_views_filters-choices_filter
-->
