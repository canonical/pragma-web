<script lang="ts">
  import type { ComponentProps } from "svelte";
  import { QueryInput } from "../lib/component/QueryInput/index.js";

  const {
    method,
    ...input
  }: Partial<ComponentProps<typeof QueryInput>> & {
    /** Draws the input in a form of this method, as a host with addresses does. */
    method?: "get" | undefined;
  } = $props();

  let value = $state("");
  let open = $state(false);
  let highlighted = $state<string>();
</script>

{#snippet field()}<QueryInput label="Filter machines" placeholder="Search or filter" {...input as object} bind:value {open} onfocus={() => { open = true; }} onblur={() => { open = false; }} {highlighted} onhighlightchange={(id) => { highlighted = id; }} />{/snippet}

{#if method === undefined}{@render field()}{:else}<form {method}>{@render field()}</form>{/if}

<!-- @component
A host that holds the text and shows a fixed list of suggestions while the
entry has focus.
-->
