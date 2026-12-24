<script lang="ts">
  import { machineCollection } from "@canonical/dataviews-core/testing";
  import { DataViews } from "../../src/lib/pattern/DataViews/index.js";
  import ScopeReader from "./ScopeReader.svelte";
  import type { FixtureProvider } from "./types.js";

  const {
    provider,
    rooted = true,
    collection = machineCollection,
    onread,
  }: {
    provider: FixtureProvider;
    /** Whether the reader stands inside a root. */
    rooted?: boolean | undefined;
    /** The collection the reader asks the root with. */
    collection?: unknown;
    /** Told the page each time the reader is told of one. */
    onread: (page: number) => void;
  } = $props();
</script>

{#if rooted}<DataViews {provider}><ScopeReader {collection} {onread} /></DataViews>{:else}<ScopeReader {collection} {onread} />{/if}

<!-- @component
A reader of the root's scope, inside a root or outside one.
-->
