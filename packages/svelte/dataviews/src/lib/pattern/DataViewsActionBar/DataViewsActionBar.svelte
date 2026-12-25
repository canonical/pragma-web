<script lang="ts">
  import { IconButton } from "../../common/IconButton/index.js";
  import { Tooltip } from "../../common/Tooltip/index.js";
  import { returnFocus } from "../../focus/index.js";
  import { readChannel } from "../../reactivity/index.js";
  import getRoot from "../../scope/getRoot.js";
  import type { DataViewsActionBarProps } from "./types.js";
  import "@canonical/styles-dataviews/pattern/DataViews/common/controls/DataViewsActionBar/styles.css";

  const {
    label,
    indicator,
    children,
    class: className,
    ...rest
  }: DataViewsActionBarProps = $props();

  const root = getRoot("DataViewsActionBar");
  const { selection } = $derived(root.provider.store);
  const count = $derived(readChannel(selection.state).ids.size);
  const { noun } = $derived(root.names);
  const clearSelection = $derived(
    root.messages.clearSelection({ count, noun }),
  );
</script>

{#if count > 0}<fieldset {...rest} aria-label={label ?? root.messages.actionBar} class={["ds data-table-action-bar contrasted", className]} {@attach returnFocus()}>{#if indicator === undefined}<span role="status" class="indicator">{root.messages.rowsSelected({ count, noun })}</span>{:else if indicator !== null}{@render indicator()}{/if}{@render children?.()}<Tooltip message={clearSelection}>{#snippet children(id)}<IconButton type="button" importance="tertiary" icon="close" class="deselect" aria-label={clearSelection} aria-describedby={id} onclick={() => selection.clear()} />{/snippet}</Tooltip></fieldset>{/if}

<!-- @component
When one or more records are selected, the action bar appears at the bottom
of the view, with the bulk actions defined for that view and a deselect
button on the far right. It also shows the number of selected items, such as
"5 items selected". Use it to delete, export or tag several records at once.

It reads the root's selection across pages, and is drawn only while something
is selected. When it leaves with the focus inside it, the focus returns to
where it came from. The rest of the props reach its `fieldset`.

`import { DataViewsActionBar } from "@canonical/dataviews-svelte";`

@throws Outside a root.

@implements ds:apps.subcomponent.data_table-action_bar

@experimental Pre-release: the whole surface is still settling, and this
name may change or move.
-->
