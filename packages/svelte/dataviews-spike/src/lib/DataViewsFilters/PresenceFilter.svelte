<script lang="ts">
  import type { Facet, SchemaFieldDefinition } from "@canonical/dataviews-core";
  import {
    spellWireKey,
    spellWireValues,
  } from "@canonical/dataviews-core/bindings";
  import { getRoot } from "../DataViews/context.js";
  import readChannel from "../reactivity/readChannel.js";
  import findHandle from "./findHandle.js";

  let {
    definition,
    isDeclared,
    isHeld,
    facet,
    linked,
  }: {
    definition: Extract<SchemaFieldDefinition, { readonly kind: "presence" }>;
    isDeclared: boolean;
    /** Whether it has the focus, and so stays. */
    isHeld: boolean;
    facet: Facet | undefined;
    linked: boolean;
  } = $props();

  const uid = $props.id();
  const root = getRoot();
  const { field } = $derived(definition);
  const handle = $derived(findHandle<boolean>(root, field, "isSet"));
  const applied = $derived.by(() => {
    const read = readChannel(handle.applied);
    return read.kind === "value" ? read.value : null;
  });
  const count = $derived.by(() => {
    if (facet?.kind !== "values") return null;
    const found = facet.values.find(({ value }) => value === true)?.count ?? {
      kind: "exact",
      value: 0,
    };
    return found.kind === "unknown" ? null : root.messages.facetCount(found);
  });
  const choices = $derived([
    { value: null, label: root.messages.presenceAny },
    { value: true, label: root.messages.presenceSet },
    { value: false, label: root.messages.presenceUnset },
  ]);
  const spell = (value: boolean | null): string =>
    value === null
      ? ""
      : spellWireValues({ field, operator: "isSet", operands: [value] }).join(
          "",
        );
</script>

{#if isDeclared || applied !== null || isHeld}
  <fieldset class="ds data-views-filters-presence" data-field={field}>
    <legend class="legend">{root.names.readFieldLabel(field)}</legend>
    {#each choices as { value, label } (value)}
      {@const described = value === true && count !== null}
      <div class="option">
        <label>
          <input
            type="radio"
            name={linked ? spellWireKey(field, "isSet") : uid}
            value={spell(value)}
            checked={applied === value}
            disabled={!isDeclared && value !== null && value !== applied}
            aria-describedby={described ? `${uid}-count` : undefined}
            onchange={() => {
              if (value === null) handle.clear();
              else handle.set([value]);
            }}
          />
          {label}
        </label>
        {#if described}
          <span id="{uid}-count" class="count">{count}</span>
        {/if}
      </div>
    {/each}
  </fieldset>
{/if}
