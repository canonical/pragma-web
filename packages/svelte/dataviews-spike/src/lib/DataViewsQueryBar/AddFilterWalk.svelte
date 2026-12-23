<script lang="ts">
  import type {
    DataViewsProvider,
    Predicate,
    PredicateOperand,
    PredicateOperator,
  } from "@canonical/dataviews-core";
  import {
    assertInvariant,
    listChipClauses,
    listConjuncts,
    type QueryBarOption,
    readEntryFormat,
    reduceFilterWalk,
    speakClause,
    suggestOptions,
  } from "@canonical/dataviews-core/bindings";
  import { tick } from "svelte";
  import { getRoot } from "../DataViews/context.js";
  import readChannel from "../reactivity/readChannel.js";
  import StepListbox from "./StepListbox.svelte";

  let {
    onadd,
    onadded,
  }: {
    /** Adds the filter and says what became of it; answers any refusal. */
    onadd: (
      predicate: Predicate,
      spoken: string,
    ) => ReturnType<DataViewsProvider["store"]["query"]["addPredicate"]>;
    /** The filter stands, in the chip of this id. */
    onadded: (chipId: string) => void;
  } = $props();

  type Action = Parameters<typeof reduceFilterWalk>[1];

  const uid = $props.id();
  const root = getRoot();
  const { messages, names } = $derived(root);
  const { schema } = $derived(root.provider.collection);
  const { query, result } = $derived(root.provider.store);
  let walk = $state.raw(reduceFilterWalk(undefined, { type: "leave" }));
  let element: HTMLElement;
  const dispatch = (action: Action): void => {
    walk = reduceFilterWalk(walk, action);
  };
  const isOpen = $derived(walk.step !== "closed");
  const definition = $derived(
    walk.field === null ? undefined : schema.findField(walk.field),
  );
  const label = $derived(
    walk.field === null ? "" : names.readFieldLabel(walk.field),
  );
  const isListed = $derived(
    walk.step === "value" && definition?.kind === "choices",
  );
  const facets = $derived.by(() => {
    if (!isListed) return { answered: null, latest: null };
    const { facets: latest, provenance } = readChannel(result.state).outcome;
    const isAnswer = provenance?.slice === readChannel(query.state).slice;
    return { answered: isAnswer ? latest : null, latest };
  });
  // A server's options are not known before its first result.
  const isLoading = $derived(
    isListed &&
      definition?.kind === "choices" &&
      definition.options === undefined &&
      facets.latest === null,
  );
  const stepName = $derived(
    walk.step === "value"
      ? messages.chooseValue({ label })
      : walk.step === "operator"
        ? messages.chooseOperator({ label })
        : messages.chooseField,
  );
  const options = $derived.by((): readonly QueryBarOption[] => {
    const { step } = walk;
    if (step === "closed" || (step === "value" && !isListed)) return [];
    return suggestOptions({
      part: step,
      // The field step holds none, so the field chosen before Back stays.
      draft:
        step === "field" || walk.field === null
          ? null
          : {
              kind: "predicate",
              origin: null,
              field: walk.field,
              operator: step === "value" ? walk.operator : null,
              operands: [],
            },
      typed: "",
      schema,
      capabilities: root.provider.capabilities,
      messages,
      names,
      facets,
      presets: [],
      presetFilter: "",
    });
  });
  const selected = $derived(
    new Set(
      walk.step === "value"
        ? walk.operands.map(String)
        : [walk.step === "field" ? walk.field : walk.operator].filter(
            (one) => one !== null,
          ),
    ),
  );
  const format = $derived(
    readEntryFormat(definition, "value", walk.typed, messages),
  );

  const leave = async (): Promise<void> => {
    dispatch({ type: "leave" });
    await tick();
    element.querySelector<HTMLElement>(".add")?.focus();
  };
  // The dialog's own request to close, as from the back gesture, leaves the
  // walk instead while it is open.
  $effect(() => {
    if (!isOpen) return;
    const dialog = element.closest("dialog");
    const cancel = (event: Event): void => {
      event.preventDefault();
      leave();
    };
    dialog?.addEventListener("cancel", cancel);
    return () => dialog?.removeEventListener("cancel", cancel);
  });

  const refuse = (reason: string): void => {
    dispatch({ type: "invalid", reason });
    root.announcer.announce(reason);
  };
  const isSame = (a: Predicate, b: Predicate): boolean =>
    a.field === b.field &&
    a.operator === b.operator &&
    a.operands.length === b.operands.length &&
    a.operands.every((operand) => b.operands.includes(operand));
  const add = (
    operator: PredicateOperator,
    operands: readonly PredicateOperand[],
  ): void => {
    const field = assertInvariant(walk.field, "an operator follows a field");
    const predicate = { field, operator, operands };
    const isHeld = listConjuncts(query.state.get().slice, field, operator).some(
      (held) => isSame({ field, operator, operands: held.operands }, predicate),
    );
    if (!isHeld) {
      const refusals = onadd(
        predicate,
        speakClause(
          { kind: "predicate", origin: null, ...predicate },
          schema,
          names,
          messages,
        ),
      );
      if (refusals.length > 0) {
        refuse(
          messages.filterRefused({
            reasons: refusals.map(({ reason }) => reason),
            retained: false,
          }),
        );
        return;
      }
    }
    dispatch({ type: "leave" });
    const chip = listChipClauses(query.state.get()).find(
      (clause) =>
        (clause.kind === "predicate" && isSame(clause.predicate, predicate)) ||
        (clause.kind === "range" &&
          (isSame(clause.lower, predicate) || isSame(clause.upper, predicate))),
    );
    onadded(assertInvariant(chip, "what was just added stands in a chip").id);
  };
  const addValue = (): void => {
    const operator = assertInvariant(walk.operator, "a value has an operator");
    if (isListed) {
      if (walk.operands.length === 0) refuse(messages.filterIncomplete(false));
      else add(operator, walk.operands);
      return;
    }
    const read = schema.validateInput(
      assertInvariant(walk.field, "a value has a field"),
      walk.typed,
      messages.decimalSeparator,
    );
    if (read.status === "valid") add(operator, read.operands);
    else {
      refuse(
        read.status === "invalid"
          ? messages.clauseInvalid(read.reason)
          : messages.filterIncomplete(false),
      );
    }
  };
  const choose = ({ choice, label: chosen }: QueryBarOption): void => {
    if (choice.kind === "preset") return;
    if (choice.kind === "value") {
      dispatch({ type: "toggleValue", operand: choice.operand });
      return;
    }
    if (choice.kind === "operator" && choice.operands !== null) {
      // An operator that brings its value, as presence does, completes it.
      add(choice.operator, choice.operands);
      return;
    }
    if (choice.kind === "field") {
      dispatch({ type: "chooseField", field: choice.field });
    } else dispatch({ type: "chooseOperator", operator: choice.operator });
    root.announcer.announce(
      messages.filterStepChosen({
        chosen:
          choice.kind === "field" ? names.readFieldLabel(choice.field) : chosen,
        step: stepName,
      }),
    );
  };
  const leaveOnEscape = (event: KeyboardEvent): void => {
    if (event.key !== "Escape") return;
    event.preventDefault();
    leave();
  };
</script>

<div
  bind:this={element}
  class={["ds data-views-query-bar-add-filter-walk", { open: isOpen }]}
>
  {#if !isOpen}
    <button
      type="button"
      class="ds button add"
      onclick={() => {
        dispatch({ type: "open" });
        root.announcer.announce(messages.chooseField);
      }}>{messages.addFilter}</button
    >
  {:else}
    <div class="bar">
      <button
        type="button"
        class="ds button tertiary back"
        onkeydown={leaveOnEscape}
        onclick={() => {
          if (walk.step === "field") leave();
          else {
            dispatch({ type: "back" });
            root.announcer.announce(stepName);
          }
        }}>{messages.goBack}</button
      >
      <span class="step">{stepName}</span>
    </div>
    {#if walk.step === "value" && !isListed}
      <div class="typed">
        <label class="label" for={uid}>{messages.clauseValue(label)}</label>
        <input
          id={uid}
          class="input"
          type="text"
          placeholder={format.template}
          aria-invalid={walk.invalid === null ? undefined : true}
          aria-describedby={[
            format.formatDescription && `${uid}-format`,
            walk.invalid && `${uid}-invalid`,
          ]
            .filter(Boolean)
            .join(" ") || undefined}
          bind:value={
            () => walk.typed, (text) => dispatch({ type: "type", text })
          }
          onkeydown={(event) => {
            leaveOnEscape(event);
            if (event.key !== "Enter" || event.isComposing) return;
            event.preventDefault();
            addValue();
          }}
          {@attach (input) => input.focus()}
        />
        {#if format.formatDescription !== undefined}
          <span id="{uid}-format" class="format">{format.formatDescription}</span>
        {/if}
      </div>
    {:else}
      {#key walk.step}
        <StepListbox
          label={stepName}
          {options}
          {selected}
          multiple={isListed}
          busy={isLoading}
          emptyText={isLoading
            ? messages.loadingSuggestions
            : messages.noSuggestions}
          describedby={walk.invalid === null ? undefined : `${uid}-invalid`}
          onchoose={choose}
          onkeydown={leaveOnEscape}
        />
      {/key}
    {/if}
    {#if walk.invalid !== null}
      <span id="{uid}-invalid" class="invalid">{walk.invalid}</span>
    {/if}
    {#if walk.step === "value"}
      <button
        type="button"
        class="ds button primary commit"
        onkeydown={leaveOnEscape}
        onclick={addValue}>{messages.addClause}</button
      >
    {/if}
  {/if}
</div>
