<script lang="ts">
  import rootContext from "../../src/lib/scope/rootContext.js";

  const { words }: { words: string } = $props();
  const root = rootContext[0]();

  // Speaks once, as the part mounts: a child's effect, which Svelte runs
  // before any effect of the root around it.
  $effect(() => {
    root.announcer.announce(words);
  });
</script>

<!-- @component
A part that announces its words through the root as soon as it mounts.
-->
