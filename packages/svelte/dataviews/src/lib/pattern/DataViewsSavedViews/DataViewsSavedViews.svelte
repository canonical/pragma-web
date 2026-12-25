<script lang="ts">
  import { createViewControls } from "@canonical/dataviews-core/bindings";
  import { SelectInput } from "@canonical/svelte-ds-global-form";
  import { Button } from "../../common/Button/index.js";
  import { runInvokerFallback } from "../../common/Invoker/index.js";
  import { reportFocus, useFocusRequest } from "../../focus/index.js";
  import { useMachine } from "../../reactivity/index.js";
  import getRoot from "../../scope/getRoot.js";
  import { DeleteConfirm } from "./common/DeleteConfirm/index.js";
  import { NameForm } from "./common/NameForm/index.js";
  import type { DataViewsSavedViewsProps } from "./types.js";
  import "@canonical/styles-dataviews/pattern/DataViews/common/controls/DataViewsSavedViews/styles.css";

  const {
    label,
    class: className,
    ...rest
  }: DataViewsSavedViewsProps = $props();

  const baseId = $props.id();
  const pickerId = `${baseId}-view`;
  const noteId = `${baseId}-modified`;
  const root = getRoot("DataViewsSavedViews");
  /** The machine takes no configuration: one identity for none. */
  const NO_CONFIG = Object.freeze({});
  const views = useMachine(createViewControls, root, () => NO_CONFIG);
  // Created while the part initialises, so a provider given no views fails
  // the mount.
  void views.machine;
  const { idle, busy, picker, actions, dialogs, pending, status, notices } =
    $derived(views.state);

  let groupRef = $state<HTMLFieldSetElement>();
  // Only focus that a closed dialog or a disabled button lost moves. The
  // dialogs are drawn inside this part, so each closes itself first: Svelte
  // runs a child's effects before its parent's.
  useFocusRequest(() => groupRef, views, { onlyIfLost: true });
</script>

<!-- The fieldset is the group: its controls under the name the label gives it, with no legend drawn. -->
<fieldset {...rest} bind:this={groupRef} aria-label={label ?? root.messages.savedViews} class={["ds data-views-saved-views", className]} {@attach reportFocus(() => views.machine)}>{#if idle}<noscript><p class="unavailable">{root.messages.viewsUnscripted}</p></noscript>{:else}<div class="controls" aria-busy={busy}><div class="picker"><label for={pickerId} class="label">{root.messages.view}</label><SelectInput id={pickerId} data-control={picker.id} options={picker.options} value={picker.value} disabled={picker.disabled} aria-describedby={picker.note === null ? undefined : noteId} onchange={({ currentTarget }) => views.machine.open(currentTarget.value)} />{#if picker.note !== null}<span id={noteId} class="modified">{picker.note}</span>{/if}</div><div class="commands">{#each actions as { id, label: text, disabled, opensDialog } (id)}<Button type="button" data-control={id} {disabled} commandfor={opensDialog ? `${baseId}-${id}` : undefined} command={opensDialog ? "show-modal" : undefined} onclick={(event) => { views.machine.choose(id); if (opensDialog) runInvokerFallback(event); }}>{text}</Button>{/each}</div></div><NameForm id={`${baseId}-${dialogs.saveAs.id}`} dialog={dialogs.saveAs} nameLabel={root.messages.viewName} cancel={root.messages.cancel} {pending} onrename={views.machine.type} onanswer={views.machine.submit} onclose={() => views.machine.close(dialogs.saveAs.id)} />{#if dialogs.rename !== null}{@const rename = dialogs.rename}<NameForm id={`${baseId}-${rename.id}`} dialog={rename} nameLabel={root.messages.viewName} cancel={root.messages.cancel} {pending} onrename={views.machine.type} onanswer={views.machine.submit} onclose={() => views.machine.close(rename.id)} />{/if}{#if dialogs.remove !== null}{@const remove = dialogs.remove}<DeleteConfirm id={`${baseId}-${remove.id}`} dialog={remove} cancel={root.messages.cancel} {pending} onanswer={views.machine.submit} onclose={() => views.machine.close(remove.id)} />{/if}<p role="status" class="status">{status}</p><div role="status" class="notices">{#each notices as notice (notice)}<p>{notice}</p>{/each}</div>{/if}</fieldset>

<!-- @component
The collection's saved views: which view is open, whether the query has moved
from it, and the way to switch, save, save as, rename and delete. It reads
the root provider's view store, and throws without one.

Without JavaScript it says only that the views are unavailable; a link to a
query still works. After a conflict the stored view is the open one: Save
overwrites it, and Revert discards the changes. A name that is empty, only
spaces or another view's is refused beside its input, before anything is
written, and Delete asks first. It also says when the arrangement is not
being saved. The rest of the props reach its `fieldset`.

`import { DataViewsSavedViews } from "@canonical/dataviews-svelte";`

@throws Outside a root, or where the root's provider was given no `views`.

@implements ds:apps.subcomponent.data_views-saved_views

@experimental Pre-release: the whole surface is still settling, and this
name may change or move.
-->
