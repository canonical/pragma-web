<script lang="ts">
  import { FilterButton } from "../../lib/component/FilterButton/index.js";
  import StatusOptions from "./StatusOptions.svelte";

  const POOLS = Array.from({ length: 24 }, (_, index) => ({
    value: `pool-${index + 1}`,
    count: (index * 7) % 13,
  }));

  let selected = $state<string[]>([]);
  let search = $state("");
  const shown = $derived(POOLS.filter(({ value }) => value.includes(search)));
</script>

<FilterButton label="Pool" applied={selected.length} appliedLabel="{selected.length} applied"><input type="search" aria-label="Search pools" bind:value={search} /><StatusOptions bind:selected values={shown} /></FilterButton>

<!-- @component
A filter over a long list, with a search field the host adds to narrow it.
-->
