<script lang="ts">
  import { DataViews } from "../../src/lib/pattern/DataViews/index.js";
  import type { FixtureProvider } from "./types.js";

  const { given }: { given: FixtureProvider } = $props();
  // The mistake under test: `$state` hands back a copy of the provider.
  // svelte-ignore state_referenced_locally
  let provider = $state(given);
</script>

<DataViews {provider} />

<!-- @component
A root over a provider held in `$state`, which the root must refuse.
-->
