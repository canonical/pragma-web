<script lang="ts">
  import Hydration from "./Hydration.fixtures.svelte";
  import { COUNTER_TEXT } from "./hydrationCases.js";

  // A text with an interactive tag, drawn as served at /__ssr/HydrationCounter.
</script>

<Hydration source={COUNTER_TEXT} tags="counter" />
