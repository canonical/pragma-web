<script lang="ts">
  import { getRoot } from "../DataViews/context.js";

  let {
    id,
    label,
    submit,
    initial,
    pending,
    onname,
  }: {
    id: string;
    label: string;
    submit: string;
    initial: string;
    pending: boolean;
    /** Answers why the name is refused, or null once it is taken. */
    onname: (name: string) => Promise<string | null>;
  } = $props();

  const uid = $props.id();
  const root = getRoot();
  // Null until edited: the input shows `initial`, as it stands.
  let edited = $state<string | null>(null);
  let refusal = $state<string | null>(null);
  let dialog: HTMLDialogElement;
  let input: HTMLInputElement;

  const refuse = (reason: string | null) => {
    refusal = reason;
    input.setCustomValidity(reason ?? "");
  };
</script>

<dialog
  bind:this={dialog}
  {id}
  aria-label={label}
  class="ds data-views-saved-views-name-form"
  onclose={() => {
    edited = null;
    refuse(null);
  }}
>
  <form
    aria-label={label}
    onsubmit={async (event) => {
      event.preventDefault();
      const reason = await onname(edited ?? initial);
      // An answer after Cancel or Escape is about a question no longer asked.
      if (!dialog.open) return;
      if (reason === null) dialog.close();
      else {
        refuse(reason);
        input.reportValidity();
        input.focus();
      }
    }}
  >
    <label for={uid} class="label">{root.messages.viewName}</label>
    <input
      bind:this={input}
      id={uid}
      required
      pattern=".*\S.*"
      aria-describedby={refusal === null ? undefined : `${uid}-error`}
      bind:value={
        () => edited ?? initial,
        (name) => {
          edited = name;
          // A refusal is about the name as it was.
          refuse(null);
        }
      }
    />
    {#if refusal !== null}<p id="{uid}-error" class="error">{refusal}</p>{/if}
    <button
      type="submit"
      class="ds button primary"
      disabled={pending}
      onclick={() => input.setCustomValidity("")}>{submit}</button
    >
    <button type="button" class="ds button" commandfor={id} command="close"
      >{root.messages.cancel}</button
    >
  </form>
</dialog>
