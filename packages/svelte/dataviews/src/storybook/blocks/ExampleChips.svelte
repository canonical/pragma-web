<script lang="ts">
  import type { Snippet } from "svelte";
  import { QueryChip } from "../../lib/component/QueryChip/index.js";
  import { QueryChips } from "../../lib/group/QueryChips/index.js";

  const {
    label,
    "aria-labelledby": labelledby,
    children,
  }: {
    /** The list's accessible name. */
    label?: string | undefined;
    /** The id of what names the list, in place of a label. */
    "aria-labelledby"?: string | undefined;
    /** Further chips, after the three. */
    children?: Snippet | undefined;
  } = $props();
</script>

{#snippet chips()}<QueryChip onremove={() => {}} removeLabel="Remove status is any of deployed, ready"><QueryChip.Segment>status</QueryChip.Segment><QueryChip.Segment condition="inclusion">is any of</QueryChip.Segment><QueryChip.Segment>deployed, ready</QueryChip.Segment></QueryChip><QueryChip onremove={() => {}} removeLabel="Remove cpu between 4 and 16"><QueryChip.Segment>cpu</QueryChip.Segment><QueryChip.Segment condition="range">between</QueryChip.Segment><QueryChip.Segment>4 and 16</QueryChip.Segment></QueryChip><QueryChip onremove={() => {}} removeLabel="Remove search web"><QueryChip.Segment>web</QueryChip.Segment></QueryChip>{@render children?.()}{/snippet}

{#if labelledby !== undefined}<QueryChips aria-labelledby={labelledby}>{@render chips()}</QueryChips>{:else}<QueryChips label={label ?? "Filters"}>{@render chips()}</QueryChips>{/if}

<!-- @component
A chips' list holding three clauses: a status, a range and a search.
-->
