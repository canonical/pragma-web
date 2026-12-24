<script lang="ts">
  import type { Condition } from "../../lib/common/ConditionMark/index.js";
  import { FilterButton } from "../../lib/component/FilterButton/index.js";
  import { COUNTED_STATUSES } from "./constants.js";
  import StatusOptions from "./StatusOptions.svelte";

  const {
    condition,
    initial = [],
  }: {
    /** What the applied clause asserts. */
    condition?: Condition | undefined;
    /** The statuses ticked as the story starts. */
    initial?: readonly string[] | undefined;
  } = $props();

  // svelte-ignore state_referenced_locally
  let selected = $state([...initial]);
  const applied = $derived(selected.length);
  const words = $derived(
    condition === "exclusion" ? `none of ${applied}` : `${applied} applied`,
  );
</script>

<FilterButton label="Status" {condition} {applied} appliedLabel={words}><StatusOptions bind:selected values={COUNTED_STATUSES} /></FilterButton>

<!-- @component
A status filter that holds its own choices.
-->
