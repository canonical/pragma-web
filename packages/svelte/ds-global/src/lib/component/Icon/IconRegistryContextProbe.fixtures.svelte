<script lang="ts">
  import { untrack } from "svelte";
  import {
    getIconRegistryContext,
    setIconRegistryContext,
  } from "./iconRegistryContext.js";
  import type { IconRegistry } from "./types.js";

  type Props = {
    /** The registry to provide; none leaves the context unset. */
    registry?: IconRegistry;
    /** Receives the registry read back from the context. */
    onread: (registry: IconRegistry | undefined) => void;
  };

  const { registry, onread }: Props = $props();

  // Context is set and read once, during initialisation.
  untrack(() => {
    if (registry) setIconRegistryContext(registry);
    onread(getIconRegistryContext());
  });
</script>
