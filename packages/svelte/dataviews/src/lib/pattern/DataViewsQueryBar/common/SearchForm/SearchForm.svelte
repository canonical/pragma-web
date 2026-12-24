<script lang="ts">
  import type { Snippet } from "svelte";
  import { HiddenQueryFields } from "../../../../common/HiddenQueryFields/index.js";
  import getRoot from "../../../../scope/getRoot.js";

  const {
    linked,
    children,
  }: {
    /** Whether an address can say a search, as a GET form needs. */
    linked: boolean;
    /** The bar's field. */
    children: Snippet;
  } = $props();

  const root = getRoot("DataViewsQueryBar");
</script>

{#if linked}<search class="search"><form method="get" onsubmit={(event) => event.preventDefault()}>{@render children()}<HiddenQueryFields provider={root.provider} /></form></search>{:else}{@render children()}{/if}

<!-- @component
The bar's field in a GET search form, where an address can say a search: its
plain input submits the search, and every other parameter rides in hidden
fields, so a search keeps them. Once scripts run, the submission is held.
Without an address, the field stands alone.
-->
