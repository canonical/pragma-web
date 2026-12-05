<script lang="ts">
  import Hydration from "./Hydration.fixtures.svelte";
  import { modeCases } from "./hydrationCases.js";
  import type { HydrationFixtureProps } from "./types.js";

  // A text with an interactive tag, drawn as served at /__ssr/HydrationCounter.
  const props = modeCases["Markdown with tags"] as HydrationFixtureProps;
</script>

<Hydration {...props} />
