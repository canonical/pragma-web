<script lang="ts">
  import type {
    Facet,
    PredicateOperand,
    SchemaFieldDefinition,
  } from "@canonical/dataviews-core";
  import {
    spellCommandHref,
    spellWireKey,
  } from "@canonical/dataviews-core/bindings";
  import { getRoot } from "../DataViews/context.js";
  import readChannel from "../reactivity/readChannel.js";
  import useSpelled from "../reactivity/useSpelled.svelte.js";
  import { phraseOperator } from "./filterWords.js";
  import findHandle from "./findHandle.js";

  let {
    definition,
    operator,
    offered,
    facet,
    serverOptions,
    linked,
  }: {
    definition: Extract<SchemaFieldDefinition, { readonly kind: "choices" }>;
    operator: "isAny" | "isNone";
    /** The operators the source declares for the field. */
    offered: readonly string[];
    facet: Facet | undefined;
    serverOptions: readonly string[];
    linked: boolean;
  } = $props();

  const uid = $props.id();
  const root = getRoot();
  const { field } = $derived(definition);
  const alternative = $derived<"isAny" | "isNone">(
    operator === "isAny" ? "isNone" : "isAny",
  );
  const read = (one: "isAny" | "isNone") =>
    findHandle<ReadonlySet<PredicateOperand>>(root, field, one);
  const handle = $derived(read(operator));
  const applied = $derived(readChannel(handle.applied));
  const selected = $derived(
    applied.kind === "value" ? applied.value : new Set<PredicateOperand>(),
  );
  const isDeclared = $derived(offered.includes(operator));
  // Any-of wherever it is declared; none-of is reached by moving a set.
  const isOffered = $derived(
    isDeclared && (operator === "isAny" || !offered.includes(alternative)),
  );
  // Each option once as its text, the set's own after those listed.
  const options = $derived<readonly PredicateOperand[]>(
    definition.options ?? [
      ...new Set([...serverOptions, ...Array.from(selected, String)]),
    ],
  );
  const counts = $derived(
    facet?.kind === "values"
      ? new Map(facet.values.map(({ value, count }) => [String(value), count]))
      : null,
  );
  const readCount = (option: PredicateOperand): string | null => {
    if (counts === null) return null;
    // A facet that lists no record holding an option counts none.
    const count = counts.get(String(option)) ?? { kind: "exact", value: 0 };
    return count.kind === "unknown" ? null : root.messages.facetCount(count);
  };
  const toggle = (option: PredicateOperand): void => {
    const next = options.filter(
      (one) => (one === option) !== selected.has(one),
    );
    if (next.length === 0) handle.clear();
    else handle.set(next);
  };
  // A set moves only onto an empty one, never over a restriction in force.
  const isMovable = $derived(
    applied.kind === "value" &&
      offered.includes(alternative) &&
      readChannel(read(alternative).applied).kind !== "value",
  );
  const move = $derived({
    remove: [{ field, operator, nth: readChannel(handle.nth) }],
    add: [{ field, operator: alternative, operands: [...selected] }],
  });
  const moveHref = useSpelled(root, () =>
    root.hydrated
      ? null
      : spellCommandHref(root.provider.store.query, {
          kind: "editPredicates",
          ...move,
        }),
  );
  const moveText = $derived(
    alternative === "isAny"
      ? root.messages.matchAnyInstead
      : root.messages.matchNoneInstead,
  );
</script>

{#if (isOffered || applied.kind === "value") && options.length > 0}
  <fieldset class="ds data-views-filters-choices">
    <legend class="legend"
      >{phraseOperator(
        root.messages,
        operator,
        root.names.readFieldLabel(field),
      )}</legend
    >
    {#each options as option, at (String(option))}
      {@const count = readCount(option)}
      <div class="option">
        <label>
          <input
            type="checkbox"
            name={linked ? spellWireKey(field, operator) : undefined}
            value={String(option)}
            disabled={!isDeclared && !selected.has(option)}
            aria-describedby={count === null ? undefined : `${uid}-${at}`}
            bind:checked={() => selected.has(option), () => toggle(option)}
          />
          {root.names.readOptionLabel(field, option)}
        </label>
        {#if count !== null}
          <span id="{uid}-{at}" class="count">{count}</span>
        {/if}
      </div>
    {/each}
    {#if isMovable && root.hydrated}
      <button
        type="button"
        id={uid}
        class="ds button tertiary switch"
        onclick={() => root.provider.store.query.editPredicates(move)}
        >{moveText}</button
      >
    {:else if isMovable && moveHref.current !== null}
      <a id={uid} class="switch" href={moveHref.current}>{moveText}</a>
    {/if}
  </fieldset>
{/if}
