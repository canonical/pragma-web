<script lang="ts">
  import type {
    Filters,
    FiltersControl,
  } from "@canonical/dataviews-core/bindings";
  import { getRoot } from "../DataViews/context.js";
  import FilterAction from "./FilterAction.svelte";

  let { control, filters }: { control: FiltersControl; filters: Filters } =
    $props();

  const uid = $props.id();
  const root = getRoot();
</script>

{#snippet option(
  type: "checkbox" | "radio",
  { id, label, value, checked, disabled, count }: Extract<
    FiltersControl,
    { readonly kind: "choices" }
  >["options"][number],
  name: string | undefined,
)}
  <div class="option">
    <label>
      <input
        {type}
        {name}
        {value}
        {checked}
        {disabled}
        aria-describedby={count === null ? undefined : `${uid}-${id}`}
        data-control={id}
        onchange={() => filters.choose(id)}
      />
      {label}
    </label>
    {#if count !== null}<span id="{uid}-{id}" class="count">{count}</span>{/if}
  </div>
{/snippet}

{#if control.kind === "choices"}
  <fieldset class="ds data-views-filters-choices">
    <legend class="legend">{control.label}</legend>
    {#each control.options as one (one.id)}
      {@render option("checkbox", one, control.name ?? undefined)}
    {/each}
    {#if control.switch !== null}
      <FilterAction action={control.switch} {filters} class="switch" />
    {/if}
  </fieldset>
{:else if control.kind === "presence"}
  <fieldset class="ds data-views-filters-presence">
    <legend class="legend">{control.label}</legend>
    {#each control.choices as one (one.id)}
      {@render option(
        "radio",
        one,
        control.name ?? (root.hydrated ? uid : undefined),
      )}
    {/each}
  </fieldset>
{:else}
  {@const { id, message, clear } = control}
  {@const hint = control.kind === "text" ? null : control.hint}
  <div
    class={[
      "ds",
      control.kind === "text"
        ? "data-views-filters-text"
        : "data-views-filters-bound",
    ]}
  >
    <label for={uid} class="label">{control.label}</label>
    {#if control.kind === "text" && control.match !== null}
      {@const { match } = control}
      <select
        class="operator"
        data-control={match.id}
        aria-label={match.label}
        bind:value={
          () => match.current, (operator) => filters.match(match.id, operator)
        }
      >
        {#each match.options as { operator, label, disabled } (operator)}
          <option value={operator} {disabled}>{label}</option>
        {/each}
      </select>
    {/if}
    <input
      id={uid}
      data-control={id}
      class="input"
      name={control.name ?? undefined}
      readonly={control.readOnly}
      aria-invalid={control.invalid}
      aria-describedby={[hint && `${uid}-hint`, message && `${uid}-feedback`]
        .filter(Boolean)
        .join(" ") || undefined}
      {...control.kind === "text"
        ? { type: "text" }
        : {
            type: control.type,
            min: control.min ?? undefined,
            max: control.max ?? undefined,
            step: control.type === "number" ? "any" : undefined,
          }}
      value={control.value}
      oninput={({ currentTarget: { value, validity } }) =>
        filters.type(id, value, !validity.badInput)}
    />
    {#if clear !== null}
      <FilterAction action={clear} {filters} class="clear" />
    {/if}
    {#if hint !== null}<p id="{uid}-hint" class="hint">{hint}</p>{/if}
    <!-- Drawn even when empty, so a message appearing is announced. -->
    <p id="{uid}-feedback" class="feedback" role="status">{message}</p>
  </div>
{/if}
{#if control.further.length > 0}
  <ul class="ds data-views-filters-further-conjuncts">
    {#each control.further as { id, label, clear, name, values } (id)}
      <li>
        <span class="conjunct">{label}</span>
        {#if name !== null}
          {#each values as value (value)}
            <input type="hidden" {name} {value} />
          {/each}
        {/if}
        <FilterAction action={clear} {filters} class="clear" />
      </li>
    {/each}
  </ul>
{/if}
