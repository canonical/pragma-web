<script lang="ts">
  import type { Facet, SchemaFieldDefinition } from "@canonical/dataviews-core";
  import { spellWireKey } from "@canonical/dataviews-core/bindings";
  import { getRoot } from "../DataViews/context.js";
  import readChannel from "../reactivity/readChannel.js";
  import ClearControl from "./ClearControl.svelte";
  import { describeFeedback, phraseOperator, readUnit } from "./filterWords.js";
  import findHandle from "./findHandle.js";

  let {
    definition,
    bound,
    isDeclared,
    facet,
    linked,
  }: {
    definition: Extract<
      SchemaFieldDefinition,
      { readonly kind: "number" | "date" }
    >;
    bound: "gte" | "lte";
    isDeclared: boolean;
    facet: Facet | undefined;
    linked: boolean;
  } = $props();

  const uid = $props.id();
  const root = getRoot();
  const { field } = $derived(definition);
  const handle = $derived(findHandle<number | string>(root, field, bound));
  const { input, feedback } = $derived(readChannel(handle.state));
  const retained = $derived(readChannel(handle.applied).kind === "value");
  const message = $derived(describeFeedback(feedback, retained, root.messages));
  const hint = $derived.by(() => {
    if (facet?.kind !== "range") return null;
    const { messages } = root;
    const found = facet[bound === "gte" ? "min" : "max"];
    return found === null
      ? null
      : (bound === "gte" ? messages.filterLowest : messages.filterHighest)(
          String(found),
        );
  });
  const describedBy = $derived(
    [hint && `${uid}-hint`, message && `${uid}-feedback`]
      .filter(Boolean)
      .join(" ") || undefined,
  );
  const name = $derived.by(() => {
    const { messages, names } = root;
    const phrase = phraseOperator(messages, bound, names.readFieldLabel(field));
    const symbol = readUnit(definition);
    return symbol === undefined
      ? phrase
      : messages.filterInUnit({ name: phrase, symbol });
  });
  // A number with units is text, so a unit can be typed after it.
  const native = $derived(
    definition.kind === "date"
      ? { type: "date" }
      : definition.units
        ? { type: "text" }
        : {
            type: "number",
            min: definition.min,
            max: definition.max,
            step: "any",
          },
  );
  let element = $state<HTMLInputElement>();
</script>

{#if isDeclared || retained}
  <div class="ds data-views-filters-bound">
    <label for={uid} class="label">{name}</label>
    <input
      bind:this={element}
      {...native}
      id={uid}
      class="input"
      name={linked ? spellWireKey(field, bound) : undefined}
      value={input}
      readonly={!isDeclared}
      aria-invalid={feedback.status === "invalid" ||
        feedback.status === "refused"}
      aria-describedby={describedBy}
      oninput={({ currentTarget }) => {
        // Nothing is edited while the text is not yet a number: "-", "1e".
        if (!currentTarget.validity.badInput) handle.edit(currentTarget.value);
      }}
      onblur={root.endSessions}
    />
    {#if retained}
      <ClearControl
        {name}
        onclear={() => {
          handle.clear();
          element?.focus();
        }}
      />
    {/if}
    {#if hint !== null}<p id="{uid}-hint" class="hint">{hint}</p>{/if}
    <!-- Drawn even when empty, so a message appearing is announced. -->
    <p id="{uid}-feedback" class="feedback" role="status">{message}</p>
  </div>
{/if}
