<script lang="ts">
  import type { DisplayStatus } from "@canonical/dataviews-core";
  import { DISPLAY_STATUS_PHASES } from "@canonical/dataviews-core/bindings";
  import type { Snippet } from "svelte";

  const {
    status,
    content,
    describe,
  }: {
    /** The status, as the core decided it. */
    status: DisplayStatus;
    /** What the application draws in place of the status's message. */
    content: Snippet<[DisplayStatus]> | undefined;
    /** The status's message, in the part's words. */
    describe: (status: DisplayStatus) => string;
  } = $props();
</script>

{#snippet words()}{#if content}{@render content(status)}{:else}{describe(status)}{/if}{/snippet}

<div class="status" data-status={status.status}>{#if DISPLAY_STATUS_PHASES[status.status] === "terminal"}<span role="status">{@render words()}</span>{:else}{@render words()}{/if}</div>

<!-- @component
The status of a renderer that is no table: why there is nothing to draw or,
above what is kept in view, what stands over it. A settled outcome is a
polite status message; a passing state is silent, as the table's status row
is.

@experimental Drawn only by the prototype cards and charts, which no entry
of the package exports: it may change, or be withdrawn with them.
-->
