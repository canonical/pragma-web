<script lang="ts">
  import {
    describeViewStatus,
    type ViewOutcome,
  } from "@canonical/dataviews-core/bindings";
  import { getRoot } from "../DataViews/context.js";
  import rescueFocus from "../focus/rescueFocus.js";
  import readChannel from "../reactivity/readChannel.js";
  import NameForm from "./NameForm.svelte";

  let { label }: { label?: string | undefined } = $props();

  const uid = $props.id();
  const root = getRoot();
  const views = $derived.by(() => {
    const { views: port } = root.provider;
    if (port === null) {
      throw new Error(
        "DataViewsSavedViews requires the views port; pass views: createSavedViews(store) to createDataViewsProvider",
      );
    }
    return port;
  });
  const {
    listing,
    current,
    modified,
    command,
    unreadable,
    views: listed,
  } = $derived(readChannel(views.state));
  const { preferences } = $derived(root.provider.store);
  const { presentationReason } = $derived(readChannel(preferences.state));
  const messages = $derived(root.messages);
  const pending = $derived(command?.status === "pending");
  const isReady = $derived(listing.status === "ready");
  const isConflicted = $derived(
    command?.status === "settled" &&
      command.command === "save" &&
      command.outcome.status === "conflict",
  );

  // Reads the saved views while they are on screen.
  $effect(() => views.observe());

  let select = $state<HTMLSelectElement>();
  let retry = $state<HTMLButtonElement>();
  let confirm = $state<HTMLDialogElement>();

  const readRefusal = async (
    answer: Promise<ViewOutcome>,
  ): Promise<string | null> => {
    const outcome = await answer;
    return outcome.status === "invalid"
      ? messages.viewNameRefused(outcome.reason)
      : null;
  };
</script>

{#snippet opener(name: string, text: string, disabled: boolean)}
  <button
    type="button"
    class="ds button"
    {disabled}
    commandfor="{uid}-{name}"
    command="show-modal">{text}</button
  >
{/snippet}

<!-- The fieldset is the group, named with no legend drawn. -->
<fieldset
  class="ds data-views-saved-views"
  aria-label={label ?? messages.savedViews}
  {@attach rescueFocus(() => (select?.disabled ? retry : select))}
>
  {#if listing.status === "idle"}
    <noscript><p class="unavailable">{messages.viewsUnscripted}</p></noscript>
  {:else}
    <div class="controls" aria-busy={listing.status === "pending" || pending}>
      <div class="picker">
        <label for="{uid}-view" class="label">{messages.view}</label>
        <select
          bind:this={select}
          id="{uid}-view"
          disabled={!isReady}
          aria-describedby={modified ? `${uid}-modified` : undefined}
          bind:value={() => current?.id ?? "", (id) => void views.open(id)}
        >
          {#if current === null}
            <option value="" disabled>{messages.viewNone}</option>
          {/if}
          {#each listed as { id, name } (id)}
            <option value={id}>{name}</option>
          {/each}
        </select>
        {#if modified}
          <span id="{uid}-modified" class="modified"
            >{messages.viewModified}</span
          >
        {/if}
      </div>
      <div class="commands">
        <button
          type="button"
          class="ds button"
          disabled={pending || current === null || !modified}
          onclick={() => void views.save()}
          >{isConflicted ? messages.overwriteView : messages.saveView}</button
        >
        <button
          type="button"
          class="ds button"
          disabled={pending || current === null || !modified}
          onclick={() => views.revert()}
          >{isConflicted
            ? messages.discardViewChanges
            : messages.revertView}</button
        >
        {@render opener("save-as", messages.saveViewAs, pending || !isReady)}
        {@render opener(
          "rename",
          messages.renameView,
          pending || current === null || !isReady,
        )}
        {@render opener(
          "remove",
          messages.deleteView,
          pending || current === null,
        )}
        {#if listing.status === "failed" || presentationReason !== null}
          <button
            bind:this={retry}
            type="button"
            class="ds button"
            onclick={() => {
              views.refresh();
              preferences.refresh();
            }}>{messages.refreshViews}</button
          >
        {/if}
      </div>
    </div>
    <NameForm
      id="{uid}-save-as"
      label={messages.saveAsForm}
      submit={messages.submitSaveAs}
      initial=""
      {pending}
      onname={(name) => readRefusal(views.saveAs(name))}
    />
    {#if current !== null}
      {#key current.id}
        <NameForm
          id="{uid}-rename"
          label={messages.renameForm(current.name)}
          submit={messages.submitRename}
          initial={current.name}
          {pending}
          onname={(name) => readRefusal(views.rename(name))}
        />
        <dialog
          bind:this={confirm}
          id="{uid}-remove"
          class="ds data-views-saved-views-confirm"
          aria-labelledby="{uid}-question"
        >
          <p id="{uid}-question" class="message">
            {messages.deleteForm(current.name)}
          </p>
          <!-- The safe answer first, so the dialog's focus starts on it. -->
          <button
            type="button"
            class="ds button"
            commandfor="{uid}-remove"
            command="close">{messages.cancel}</button
          >
          <button
            type="button"
            class="ds button destructive"
            disabled={pending}
            onclick={async () => {
              // A removed view takes its dialog with it.
              if ((await views.remove()).status !== "removed") confirm?.close();
            }}>{messages.submitDelete}</button
          >
        </dialog>
      {/key}
    {/if}
    <p role="status" class="status">
      {describeViewStatus(command, modified, messages)}
    </p>
    <div role="status" class="notices">
      {#if listing.status === "pending"}<p>{messages.viewsPending}</p>{/if}
      {#if listing.status === "failed"}
        <p>{messages.viewsUnavailable(listing.reason)}</p>
      {/if}
      {#if unreadable.length > 0}
        <p>{messages.viewsUnreadable(unreadable.length)}</p>
      {/if}
      {#if presentationReason !== null}
        <p>{messages.presentationUnsaved(presentationReason)}</p>
      {/if}
    </div>
  {/if}
</fieldset>
