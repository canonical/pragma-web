<script lang="ts">
  import type { SchemaFieldDefinition } from "@canonical/dataviews-core";
  import {
    isNarrowingIssue,
    listFacetOptions,
    listHiddenFields,
    listOfferedOperators,
  } from "@canonical/dataviews-core/bindings";
  import HiddenFields from "../common/HiddenFields.svelte";
  import { getRoot } from "../DataViews/context.js";
  import rescueFocus from "../focus/rescueFocus.js";
  import readChannel from "../reactivity/readChannel.js";
  import useSpelled from "../reactivity/useSpelled.svelte.js";
  import BoundFilter from "./BoundFilter.svelte";
  import ChoicesFilter from "./ChoicesFilter.svelte";
  import FurtherConjuncts from "./FurtherConjuncts.svelte";
  import type { TextFilterOperator } from "./filterWords.js";
  import LinkRefusals from "./LinkRefusals.svelte";
  import PresenceFilter from "./PresenceFilter.svelte";
  import TextFilter from "./TextFilter.svelte";

  let {
    label,
    primary = [],
  }: {
    label?: string | undefined;
    /** The fields drawn first; the others stand under "More filters". */
    primary?: readonly string[] | undefined;
  } = $props();

  const root = getRoot();
  const { schema } = $derived(root.provider.collection);
  const query = $derived(readChannel(root.provider.store.query.state));
  const { outcome } = $derived(readChannel(root.provider.store.result.state));

  const spellRestriction = ({ filter, search }: typeof query.slice) =>
    JSON.stringify([filter, search]);
  // The facets of the answer to the applied filter and search, if it is one.
  const answered = $derived(
    outcome.provenance &&
      spellRestriction(outcome.provenance.slice) ===
        spellRestriction(query.slice)
      ? outcome.facets
      : null,
  );
  // A server's options once listed stay listed, whatever a later answer has.
  const seen = new Map<string, Set<string>>();
  const serverOptions = $derived.by(() => {
    for (const [field, facet] of Object.entries(outcome.facets ?? {})) {
      const known = seen.get(field) ?? [];
      seen.set(field, new Set([...known, ...listFacetOptions(facet)]));
    }
    return new Map([...seen].map(([field, options]) => [field, [...options]]));
  });
  const readOptions = (field: string): readonly string[] =>
    serverOptions.get(field) ?? [];

  const isRestricted = (field: string): boolean =>
    query.slice.filter.some((one) => one.field === field);
  /** The operators text stands under, in the kind's order. */
  const listStanding = (field: string) =>
    schema
      .listOperators(field)
      .filter((operator) =>
        query.slice.filter.some(
          (one) => one.field === field && one.operator === operator,
        ),
      ) as TextFilterOperator[];
  const listOffered = (definition: SchemaFieldDefinition) =>
    listOfferedOperators(definition, root.provider.capabilities);

  // The presence field with the focus, which stays drawn while it has it.
  let held = $state<string>();
  // The fields outside "More filters" as it was opened, until it closes.
  let pinned = $state.raw<ReadonlySet<string> | null>(null);
  let details = $state<HTMLDetailsElement>();
  const isShown = (field: string): boolean =>
    primary.includes(field) || isRestricted(field) || held === field;
  const pin = () => {
    pinned = new Set(schema.fields.map(({ field }) => field).filter(isShown));
  };
  // Pins what a reader opened before scripts ran, once.
  $effect(() => {
    if (details?.open && pinned === null) pin();
  });
  const definitions = $derived.by(() => {
    if (primary.length === 0) return { outside: schema.fields, inside: [] };
    const first = primary.map((field) => {
      const definition = schema.findField(field);
      if (definition === undefined) {
        throw new Error(`the schema has no field "${field}" to mark primary`);
      }
      return definition;
    });
    const rest = schema.fields.filter(({ field }) => !primary.includes(field));
    const isOutside = ({ field }: SchemaFieldDefinition) =>
      pinned === null ? isShown(field) : pinned.has(field);
    const hasControl = (definition: SchemaFieldDefinition) =>
      isRestricted(definition.field) ||
      (listOffered(definition).length > 0 &&
        (definition.kind !== "choices" ||
          definition.options !== undefined ||
          readOptions(definition.field).length > 0));
    return {
      outside: [...first, ...rest.filter(isOutside)],
      inside: rest.filter((one) => !isOutside(one) && hasControl(one)),
    };
  });

  const refused = $derived(
    query.refused.filter(isNarrowingIssue).map(({ parameter }) => parameter),
  );
  const href = useSpelled(root, () =>
    root.provider.store.query.spellHref({
      slice: { ...query.slice, filter: [] },
      window: { ...query.window, page: 1, cursor: null },
    }),
  );
  const linked = $derived(href.current !== null);
  let group: HTMLElement;
</script>

{#snippet control(definition: SchemaFieldDefinition)}
  {@const { field } = definition}
  {@const offered = listOffered(definition)}
  {@const facet = answered?.[field]}
  {#if definition.kind === "choices"}
    {#each ["isAny", "isNone"] as const as operator (operator)}
      <ChoicesFilter
        {definition}
        {operator}
        {offered}
        {facet}
        {linked}
        serverOptions={readOptions(field)}
      />
      <FurtherConjuncts {definition} {operator} {linked} />
    {/each}
  {:else if definition.kind === "presence"}
    <PresenceFilter
      {definition}
      {facet}
      {linked}
      isDeclared={offered.length > 0}
      isHeld={held === field}
    />
    <FurtherConjuncts {definition} operator="isSet" {linked} />
  {:else if definition.kind === "text"}
    {@const standing = listStanding(field)}
    {@const rows = standing.length > 0 || offered.length === 0 ? standing : [null]}
    {#each rows as operator, at (at)}
      <TextFilter
        {field}
        {linked}
        standing={operator}
        offered={offered as readonly TextFilterOperator[]}
        taken={standing.filter((other) => other !== operator)}
      />
      {#if operator !== null}
        <FurtherConjuncts {definition} {operator} {linked} />
      {/if}
    {/each}
  {:else}
    {#each ["gte", "lte"] as const as bound (bound)}
      <BoundFilter
        {definition}
        {bound}
        {facet}
        {linked}
        isDeclared={(offered as readonly string[]).includes(bound)}
      />
      <FurtherConjuncts {definition} operator={bound} {linked} />
    {/each}
  {/if}
{/snippet}

<form
  method={linked ? "get" : undefined}
  class="ds data-views-filters"
  onsubmit={(event) => {
    event.preventDefault();
    root.endSessions();
  }}
  onfocusin={({ target }) => {
    held = (target as Element).closest<HTMLElement>("[data-field]")?.dataset[
      "field"
    ];
  }}
  onfocusout={({ relatedTarget }) => {
    if (relatedTarget === null) held = undefined;
  }}
  {@attach rescueFocus(() => group)}
>
  <!-- Takes the focus of a control that leaves with what it removed. -->
  <fieldset bind:this={group} class="group" tabindex="-1">
    <legend class="legend">{label ?? root.messages.filters}</legend>
    {#each definitions.outside as definition (definition.field)}
      {@render control(definition)}
    {/each}
    {#if primary.length > 0 && (definitions.inside.length > 0 || pinned)}
      <details bind:this={details} class="more" open={pinned !== null}>
        <!-- svelte-ignore a11y_no_noninteractive_element_interactions -->
        <summary
          class="summary"
          onclick={(event) => {
            // The pin opens it, not the platform.
            event.preventDefault();
            if (pinned === null) pin();
            else pinned = null;
          }}>{root.messages.moreFilters}</summary
        >
        {#each definitions.inside as definition (definition.field)}
          {@render control(definition)}
        {/each}
      </details>
    {/if}
  </fieldset>
  <LinkRefusals issues={query.refused} />
  {#if linked}
    <HiddenFields fields={listHiddenFields(href.current, refused)} />
    <button type="submit" class="ds button submit"
      >{root.messages.submitFilters}</button
    >
  {/if}
</form>
