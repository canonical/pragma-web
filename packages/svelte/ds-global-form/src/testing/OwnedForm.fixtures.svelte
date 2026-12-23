<script lang="ts">
  import { Field, type FieldProps, Form } from "../lib/pattern/index.js";
  import type { FormOwner } from "../lib/utils/index.js";
  import Bound from "./Bound.fixtures.svelte";

  // Renders fields in a Form with the given owner. The `bound` field binds its
  // value to local state instead, printed for the test to read.
  let {
    owner,
    novalidate,
    onsubmit,
    fields,
    bound,
    value = $bindable(),
    show = true,
  }: {
    owner?: FormOwner;
    novalidate?: boolean;
    onsubmit?: (event: SubmitEvent) => void;
    fields: FieldProps[];
    bound?: FieldProps;
    value?: unknown;
    show?: boolean;
  } = $props();
</script>

<Form
  {owner}
  {novalidate}
  onsubmit={(event) => {
    event.preventDefault();
    onsubmit?.(event);
  }}
>
  {#if show}{#each fields as field (field)}<Field {...field} />{/each}{/if}
  {#if bound}<Bound of={Field} {...bound} bind:value />{/if}
</Form>
