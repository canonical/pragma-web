<script lang="ts">
  import type {
    PredicateOperator,
    SchemaFieldDefinition,
  } from "@canonical/dataviews-core";
  import {
    spellCommandHref,
    spellWireKey,
    spellWireValues,
  } from "@canonical/dataviews-core/bindings";
  import { getRoot } from "../DataViews/context.js";
  import readChannel from "../reactivity/readChannel.js";
  import useSpelled from "../reactivity/useSpelled.svelte.js";
  import ClearControl from "./ClearControl.svelte";
  import { phraseOperator, readUnit } from "./filterWords.js";
  import findHandle from "./findHandle.js";

  let {
    definition,
    operator,
    linked,
  }: {
    definition: SchemaFieldDefinition;
    operator: PredicateOperator;
    linked: boolean;
  } = $props();

  const root = getRoot();
  const { field } = $derived(definition);
  const others = $derived(
    readChannel(findHandle(root, field, operator).others),
  );
  const phrase = $derived.by(() => {
    const { messages, names } = root;
    const name = phraseOperator(
      messages,
      operator,
      names.readFieldLabel(field),
    );
    const symbol = readUnit(definition);
    return symbol === undefined
      ? name
      : messages.filterInUnit({ name, symbol });
  });
  const rows = useSpelled(root, () =>
    others.map(({ nth, operands }, place) => {
      const values = spellWireValues({ field, operator, operands });
      return {
        nth,
        values,
        key: spellWireKey(field, operator, place + 1),
        name:
          operator === "isSet"
            ? root.messages.operatorPhrase({
                operator,
                operands,
                label: phrase,
              })
            : root.messages.filterAlso({ phrase, values }),
        href: spellCommandHref(root.provider.store.query, {
          kind: "removePredicate",
          field,
          operator,
          nth,
        }),
      };
    }),
  );
</script>

{#if rows.current.length > 0}
  <ul class="ds data-views-filters-further-conjuncts">
    {#each rows.current as { nth, values, key, name, href } (nth)}
      <li>
        <span class="conjunct">{name}</span>
        {#if linked}
          {#each values as value (value)}
            <input type="hidden" name={key} {value} />
          {/each}
        {/if}
        <ClearControl
          {name}
          {href}
          onclear={() =>
            root.provider.store.query.removePredicate({ field, operator, nth })}
        />
      </li>
    {/each}
  </ul>
{/if}
