<script lang="ts">
  import MultiSelect from "./MultiSelect.svelte";
  import type { MultiSelectProps } from "./types.js";

  let { selected: initial, onchange, ...props }: MultiSelectProps = $props();
  let selected = $derived(initial);
</script>

<MultiSelect
  {...props}
  {selected}
  onchange={(values) => {
    selected = values;
    onchange(values);
  }}
/>
