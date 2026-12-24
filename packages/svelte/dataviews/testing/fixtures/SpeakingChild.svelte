<script lang="ts">
  import { DataViews } from "../../src/lib/pattern/DataViews/index.js";
  import Speaker from "./Speaker.svelte";
  import type { FixtureProvider } from "./types.js";

  const { provider, words }: { provider: FixtureProvider; words: string } =
    $props();
</script>

<DataViews {provider}><Speaker {words} /></DataViews>

<!-- @component
A root around a part that speaks as it mounts.
-->
