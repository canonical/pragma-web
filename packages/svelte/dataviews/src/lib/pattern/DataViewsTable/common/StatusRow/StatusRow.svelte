<script lang="ts">
  import type { DisplayStatus } from "@canonical/dataviews-core";
  import {
    DISPLAY_STATUS_PHASES,
    describeStatus,
  } from "@canonical/dataviews-core/bindings";
  import type { Snippet } from "svelte";
  import type { EntryPlacement } from "../../../../virtualization/types.js";
  import tableContext from "../tableContext.js";

  const {
    status,
    content,
    span,
    placement,
  }: {
    status: DisplayStatus;
    /** What the application draws in place of the status's message. */
    content: Snippet<[DisplayStatus]> | undefined;
    /** How many tracks the one cell spans: all of the row's. */
    span: number;
    /** Where a virtualized body places the row; left out, it is not placed. */
    placement?: EntryPlacement | undefined;
  } = $props();

  const { scope } = tableContext[0]();
</script>

{#snippet words()}{#if content}{@render content(status)}{:else}{describeStatus(status, scope.messages, scope.names)}{/if}{/snippet}

<tr class="ds data-table-status-row" aria-rowindex={placement?.position} style:margin-block-start={placement === undefined || placement.gap === 0 ? undefined : `${placement.gap}px`} {@attach placement?.attach} data-status={status.status}><td class="cell" colspan={span}>{#if DISPLAY_STATUS_PHASES[status.status] === "terminal"}<span role="status">{@render words()}</span>{:else}{@render words()}{/if}</td></tr>

<!-- @component
The table's status row: one cell for the whole table, saying why there are no
rows or, above rows kept in view, what stands over them. A settled outcome is
a polite status message; a passing state is silent.

@implements ds:apps.subcomponent.data_table-status_row
-->
