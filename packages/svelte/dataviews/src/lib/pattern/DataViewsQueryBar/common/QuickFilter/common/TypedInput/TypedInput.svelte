<script lang="ts">
  import {
    type KeyPress,
    readKeyPress,
  } from "@canonical/dataviews-core/bindings";
  import { DateInput, TextInput } from "@canonical/svelte-ds-global-form";
  import type { Attachment } from "svelte/attachments";
  import { adoptEdit } from "../../../../../../reactivity/index.js";
  import type { PanelFilter, QuickFilterCommands } from "../../types.js";
  import "@canonical/styles-dataviews/pattern/DataViews/common/controls/DataViewsQueryBar/common/QuickFilter/common/TypedInput/styles.css";

  const {
    kind,
    input,
    hintId,
    filters,
  }: {
    kind: PanelFilter<"number" | "date" | "text">["kind"];
    input: PanelFilter<"number" | "date" | "text">["inputs"][number];
    /** The id of the hint that describes every input of the panel. */
    hintId?: string | undefined;
    filters: QuickFilterCommands;
  } = $props();

  const baseId = $props.id();
  const labelId = `${baseId}-label`;
  const errorId = `${baseId}-error`;
  const { id, label, value, fault, name } = $derived(input);
  const describedBy = $derived(
    [hintId, fault === null ? undefined : errorId]
      .filter((one) => one !== undefined)
      .join(" ") || undefined,
  );
  const Input = $derived(kind === "date" ? DateInput : TextInput);

  /** The press that commits what an input holds. */
  const ENTER: KeyPress = {
    key: "Enter",
    shift: false,
    modified: false,
    composing: false,
    caret: null,
  };
  /** Tell the machine what the input holds, and have it applied. */
  const commit = (text: string, isReadable: boolean): void => {
    filters.type(id, text, isReadable);
    filters.press(id, ENTER);
  };
  /** What the machine has the input show now, before it is drawn. */
  const readShown = (): string | undefined =>
    filters.state
      .get()
      .filters.flatMap((filter) => ("inputs" in filter ? filter.inputs : []))
      .find((one) => one.id === id)?.value;
  /**
   * What the reader typed before scripts started, and the value as it is
   * written that it applied as. It is shown in that value's place while the
   * reader, who may be typing on, stays in the input.
   */
  let early = $state.raw<{
    readonly text: string;
    readonly written: string | undefined;
  } | null>(null);
  /** Whether the reader is typing, as an input event under way says. */
  let isTyping = false;
  /**
   * What binds the input. What is typed waits for Enter, or for the focus to
   * leave. The reset of a form that holds the input is told of too, and
   * applies at once: nobody types it, so nothing would come to commit it. It
   * always reads, though the input may still hold what does not.
   */
  const typed = adoptEdit<string, HTMLInputElement>(
    () => (early !== null && early.written === value ? early.text : value),
    (control, text) => {
      early = null;
      if (isTyping) filters.type(id, text, !control.validity.badInput);
      else commit(text, true);
      isTyping = false;
    },
    (control, text) => {
      commit(text, !control.validity.badInput);
      if (control.matches(":focus")) early = { text, written: readShown() };
    },
  );
  /** Whether the input is on the page, with scripts running. */
  let isKnown = false;
  /**
   * What the input shows. A server draws an empty one with no value at all:
   * where one is written out, Svelte takes it off as it takes the page over,
   * which empties a date half typed before. The inputs draw no value for
   * undefined, though their types do not let it be passed.
   */
  const readValue = (): string =>
    typed.get() || ((isKnown ? "" : undefined) as string);
  /**
   * Make the input known. A date half typed before scripts started reads as
   * empty, as one nobody touched does, so only the input says it was edited.
   * The value it was drawn with is taken off before Svelte does, for the
   * same reason.
   */
  const attach: Attachment<HTMLInputElement> = (control) => {
    isKnown = true;
    if (control.validity.badInput) {
      control.removeAttribute("value");
      typed.set(control.value);
    }
    return typed.attach(control);
  };
  /** Enter applies what is typed, which then shows as it is written. */
  const handleKeyDown = (
    event: KeyboardEvent & { currentTarget: HTMLInputElement },
  ): void => {
    if (!filters.press(id, readKeyPress(event, event.currentTarget))) return;
    event.preventDefault();
    early = null;
  };
</script>

<div class="ds data-views-quick-filter-typed"><div class="field"><span id={labelId} class="label">{label}</span><Input name={name ?? undefined} bind:value={readValue, typed.set} inputmode={kind === "number" ? "decimal" : undefined} data-control={id} aria-labelledby={labelId} aria-invalid={fault === null ? undefined : true} aria-describedby={describedBy} oninputcapture={() => { isTyping = true; }} onkeydown={handleKeyDown} onblur={() => { early = null; }} {@attach attach} /></div>{#if fault !== null}<p id={errorId} class="error">{fault}</p>{/if}</div>

<!-- @component
One typed value of a quick filter's panel: a labelled input showing the value
that applies, a date in a native date input. Enter, or leaving the input,
commits what was typed; emptied, it removes the value. A value that does not
read keeps the one that applied: the input is marked invalid and described by
why. A date with a part cleared or half typed reads as empty, and is told so.
What was typed before scripts ran is committed once they do, and stays as it
was typed until the reader leaves the input or the value changes.
-->
