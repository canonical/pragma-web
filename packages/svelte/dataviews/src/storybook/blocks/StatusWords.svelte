<script lang="ts">
  import { FilterOptions } from "../../lib/component/FilterOptions/index.js";
  import { STATUSES } from "./constants.js";

  const {
    initial = null,
  }: {
    /** The status current as the story starts; "All" without one. */
    initial?: string | null | undefined;
  } = $props();

  // svelte-ignore state_referenced_locally
  let status = $state(initial);
</script>

<FilterOptions label="Status" options={[{ value: "", label: "All", current: status === null, onselect: () => { status = null; } }, ...STATUSES.map(({ value, count }) => ({ value, label: value, count, current: status === value, onselect: () => { status = value; } }))]} />

<!-- @component
One status at a time, after "All", as a radio group behaves.
-->
