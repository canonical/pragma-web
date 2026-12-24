<script lang="ts">
  import type { ViewControlsState } from "@canonical/dataviews-core/bindings";
  import type { Attachment } from "svelte/attachments";
  import { Button } from "../../../../common/Button/index.js";
  import { runInvokerFallback } from "../../../../common/Invoker/index.js";

  const {
    id,
    dialog,
    cancel,
    pending,
    onanswer,
    onclose,
  }: {
    /** The dialog's id, which its command and its cancel button name. */
    id: string;
    /** The dialog as the machine holds it: its question and its answer. */
    dialog: NonNullable<ViewControlsState["dialogs"]["remove"]>;
    cancel: string;
    /** Whether a command is in flight: nothing is sent twice. */
    pending: boolean;
    onanswer: () => void;
    /** Told as the dialog has closed, by Escape or its cancel button too. */
    onclose: () => void;
  } = $props();

  const messageId = $props.id();
  const { title, submit, open } = $derived(dialog);

  /** Close the dialog once the machine says it is closed. */
  const followOpen: Attachment<HTMLDialogElement> = (element) => {
    // Closes the dialog each time the machine's state says it is closed,
    // before the part moves the focus: a modal dialog left open would keep
    // it. A dialog that is closed already hears nothing.
    $effect(() => {
      if (!open && element.open) element.close();
    });
  };
</script>

<dialog {id} aria-labelledby={messageId} class="ds data-views-saved-views-confirm" onclose={({ currentTarget }) => { if (!currentTarget.open) onclose(); }} {@attach followOpen}><p id={messageId} class="message">{title}</p>
  <!-- The safe answer comes first, so the dialog's focus starts on it. -->
  <Button type="button" commandfor={id} command="close" onclick={runInvokerFallback}>{cancel}</Button><Button type="button" class="destructive" disabled={pending} onclick={onanswer}>{submit}</Button></dialog>

<!-- @component
A dialog that asks before the open view is deleted, its focus starting on
the answer that deletes nothing. The platform opens it, from the command that
names it, and the machine closes it.
-->
