<script lang="ts">
  import type { ViewControlsState } from "@canonical/dataviews-core/bindings";
  import { TextInput } from "@canonical/svelte-ds-global-form";
  import type { Attachment } from "svelte/attachments";
  import { Button } from "../../../../common/Button/index.js";
  import { runInvokerFallback } from "../../../../common/Invoker/index.js";
  import "@canonical/styles-dataviews/pattern/DataViews/common/controls/DataViewsSavedViews/common/NameForm/styles.css";

  const {
    id,
    dialog,
    nameLabel,
    cancel,
    pending,
    onrename,
    onanswer,
    onclose,
  }: {
    /** The dialog's id, which its command and its cancel button name. */
    id: string;
    /** The dialog as the machine holds it: its words, its name, its refusal. */
    dialog: ViewControlsState["dialogs"]["saveAs"];
    nameLabel: string;
    cancel: string;
    /** Whether a command is in flight: nothing is sent twice. */
    pending: boolean;
    onrename: (name: string) => void;
    onanswer: () => void;
    /** Told as the dialog has closed, by Escape or its cancel button too. */
    onclose: () => void;
  } = $props();

  const baseId = $props.id();
  const labelId = `${baseId}-label`;
  const errorId = `${baseId}-error`;
  const { title, submit, submitId, name, refusal, open } = $derived(dialog);
  let inputRef = $state<HTMLInputElement>();

  /** Close the dialog once the machine says it is closed. */
  const followOpen: Attachment<HTMLDialogElement> = (element) => {
    // Closes the dialog each time the machine's state says it is closed,
    // before the part moves the focus: a modal dialog left open would keep
    // it. A dialog that is closed already hears nothing.
    $effect(() => {
      if (!open && element.open) element.close();
    });
  };

  /** Make a refused name the input's own validity. */
  const followRefusal: Attachment<HTMLInputElement> = (input) => {
    inputRef = input;
    // Sets the refusal each time the machine's state brings one, or takes it
    // away, and shows it. Reporting takes the focus in every engine that
    // shows a bubble; the focus call is for the ones that do not.
    $effect(() => {
      input.setCustomValidity(refusal ?? "");
      if (refusal === null) return;
      input.reportValidity();
      input.focus();
    });
  };
</script>

<dialog {id} aria-label={title} class="ds data-views-saved-views-name-form" onclose={({ currentTarget }) => { if (!currentTarget.open) onclose(); }} {@attach followOpen}><form aria-label={title} onsubmit={(event) => { event.preventDefault(); onanswer(); }}><span id={labelId} class="label">{nameLabel}</span><TextInput value={name} required pattern=".*\S.*" aria-labelledby={labelId} aria-describedby={refusal === null ? undefined : errorId} oninput={({ currentTarget }: { currentTarget: HTMLInputElement }) => onrename(currentTarget.value)} {@attach followRefusal} />{#if refusal !== null}<p id={errorId} class="error">{refusal}</p>{/if}
    <!-- The last refusal was about the last answer: the press asks again, or the browser would keep the same name from being sent. -->
    <Button type="submit" importance="primary" data-control={submitId} disabled={pending} onclick={() => inputRef?.setCustomValidity("")}>{submit}</Button><Button type="button" commandfor={id} command="close" onclick={runInvokerFallback}>{cancel}</Button></form></dialog>

<!-- @component
A dialog that asks for a view's name: saving the query as a new view, or
renaming the open one. The platform opens it, from the command that names it,
and the machine closes it. A name the store refuses is the input's own
validity, shown beside it.
-->
