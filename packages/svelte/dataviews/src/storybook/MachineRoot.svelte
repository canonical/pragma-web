<script lang="ts">
  import type { Snippet } from "svelte";
  import { DataViews } from "../lib/pattern/DataViews/index.js";
  import createStoryProvider from "./createStoryProvider.js";
  import type { MachineProviderConfig, StoryNames } from "./types.js";

  const {
    options,
    messages,
    labels,
    children,
  }: StoryNames & {
    /** How the story sets its provider up. */
    options?: MachineProviderConfig | undefined;
    /** The parts, and whatever stands between them. */
    children: Snippet;
  } = $props();

  // Built once, as an application builds its own.
  // svelte-ignore state_referenced_locally
  const provider = createStoryProvider(options);
</script>

<DataViews {provider} {messages} {labels}>{@render children()}</DataViews>

<!-- @component
A root over one story's machine provider, built once, speaking the story's
messages where it has some.
-->
