<script lang="ts">
  import type { Component } from "svelte";
  import { Form, type FormOwner } from "../lib/index.js";

  let {
    owner,
    of: FieldComponent,
    ...rest
  }: {
    owner: FormOwner;
    // biome-ignore lint/suspicious/noExplicitAny: fixture renders any exported *Field
    of: Component<any>;
    [key: string]: unknown;
  } = $props();
</script>

<Form {owner} onsubmit={(event) => event.preventDefault()}>
  <FieldComponent {...rest} />
</Form>
