<script lang="ts">
  import type {
    FilterHandle,
    PredicateOperand,
  } from "@canonical/dataviews-core";
  import { spellWireKey } from "@canonical/dataviews-core/bindings";
  import { CheckboxInput, Field } from "@canonical/svelte-ds-global-form";
  import { getDataViewsRoot } from "../DataViews/context.js";
  import useDataViewsValue from "../reactivity/useDataViewsValue.svelte.js";

  let {
    field,
    label,
    options,
    counts,
    handle,
    control,
  }: {
    field: string;
    label: string;
    options: readonly string[];
    counts: ReadonlyMap<string, string>;
    handle: FilterHandle<ReadonlySet<PredicateOperand>>;
    /** Which control draws it: its own checkboxes, or the form's field. */
    control: "checkboxes" | "field";
  } = $props();

  const root = getDataViewsRoot("DataViewsFilters");
  const uid = $props.id();
  const applied = useDataViewsValue(() => handle.applied);
  const selected = $derived(
    applied.current.kind === "value"
      ? options.filter((option) =>
          (
            applied.current as { value: ReadonlySet<PredicateOperand> }
          ).value.has(option),
        )
      : [],
  );
  const name = $derived(spellWireKey(field, "isAny"));
  // The selection is read when the edit runs, so two boxes ticked before
  // hydration both apply.
  const apply = (readNext: () => readonly string[]) =>
    root.applyEdit(() => {
      const next = readNext();
      if (next.length === 0) handle.clear();
      else handle.set(next);
    });
</script>

{#if control === "field"}
  <Field
    inputType="choices"
    {name}
    {label}
    isMultiple
    isOptional
    layout="stacked"
    options={options.map((option) => ({
      value: option,
      label: `${option} (${counts.get(option) ?? 0})`,
    }))}
    bind:value={() => selected, (next) => apply(() => (next ?? []) as string[])}
  />
{:else}
  <fieldset class="ds data-views-filters-choices">
    <legend class="legend">{label}</legend>
    {#each options as option, place (option)}
      <div class="option">
        <label
          ><CheckboxInput
            {name}
            value={option}
            aria-describedby={`${uid}-${place}`}
            bind:checked={
              () => selected.includes(option),
              (checked) =>
                apply(() =>
                  options.filter((each) =>
                    each === option ? checked : selected.includes(each),
                  ),
                )
            }
          />
          {option}</label
        >
        <span id={`${uid}-${place}`} class="count"
          >{counts.get(option) ?? 0}</span
        >
      </div>
    {/each}
  </fieldset>
{/if}
