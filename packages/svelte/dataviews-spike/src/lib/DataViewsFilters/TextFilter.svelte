<script lang="ts">
  import { spellWireKey } from "@canonical/dataviews-core/bindings";
  import { tick } from "svelte";
  import { getRoot } from "../DataViews/context.js";
  import readChannel from "../reactivity/readChannel.js";
  import ClearControl from "./ClearControl.svelte";
  import type { TextFilterOperator } from "./filterWords.js";
  import { describeFeedback, phraseOperator } from "./filterWords.js";
  import findHandle from "./findHandle.js";

  let {
    field,
    standing,
    offered,
    taken,
    linked,
  }: {
    field: string;
    /** The operator text stands under, or null while none does. */
    standing: TextFilterOperator | null;
    offered: readonly TextFilterOperator[];
    /** The operators other controls of the field stand under. */
    taken: readonly TextFilterOperator[];
    linked: boolean;
  } = $props();

  const uid = $props.id();
  const root = getRoot();
  let chosen = $state<TextFilterOperator>("contains");
  const operator = $derived(
    standing ??
      (offered.includes(chosen) ? chosen : (offered[0] ?? "contains")),
  );
  const handle = $derived(findHandle<string>(root, field, operator));
  const { input, feedback } = $derived(readChannel(handle.state));
  const applied = $derived(readChannel(handle.applied));
  const retained = $derived(applied.kind === "value");
  const message = $derived(describeFeedback(feedback, retained, root.messages));
  const label = $derived(root.names.readFieldLabel(field));
  const name = $derived(phraseOperator(root.messages, operator, label));
  const isDeclared = $derived(offered.includes(operator));
  let element: HTMLInputElement;

  const choose = async (
    next: TextFilterOperator,
    form: HTMLFormElement | null,
  ) => {
    chosen = next;
    if (applied.kind !== "value") return;
    root.provider.store.query.editPredicates({
      remove: [{ field, operator, nth: readChannel(handle.nth) }],
      add: [{ field, operator: next, operands: [applied.value] }],
    });
    // The text may have moved to another control: the choice's focus follows.
    await tick();
    [...(form?.querySelectorAll<HTMLElement>("select[data-control]") ?? [])]
      .find(({ dataset }) => dataset["control"] === `${field}:${next}`)
      ?.focus();
  };
</script>

<div class="ds data-views-filters-text">
  <label for={uid} class="label">{name}</label>
  <!-- Once scripts run: a choice could not rename the input before. -->
  {#if root.hydrated && isDeclared && offered.length > 1}
    <select
      class="operator"
      data-control="{field}:{operator}"
      aria-label={root.messages.filterMatch(label)}
      value={operator}
      onchange={({ currentTarget }) =>
        choose(currentTarget.value as TextFilterOperator, currentTarget.form)}
    >
      {#each offered as one (one)}
        <option value={one} disabled={one !== operator && taken.includes(one)}
          >{phraseOperator(root.messages, one, label)}</option
        >
      {/each}
    </select>
  {/if}
  <input
    bind:this={element}
    id={uid}
    class="input"
    type="text"
    name={linked ? spellWireKey(field, operator) : undefined}
    readonly={!isDeclared}
    aria-invalid={feedback.status === "invalid" ||
      feedback.status === "refused"}
    aria-describedby={message === null ? undefined : `${uid}-feedback`}
    bind:value={() => input, (text) => handle.edit(text)}
    onblur={root.endSessions}
  />
  {#if retained}
    <ClearControl
      {name}
      onclear={() => {
        handle.clear();
        element.focus();
      }}
    />
  {/if}
  <p id="{uid}-feedback" class="feedback" role="status">{message}</p>
</div>
