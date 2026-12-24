<script lang="ts">
  const { onsetup }: { onsetup: () => void } = $props();

  // svelte-ignore state_referenced_locally
  onsetup();
</script>

<!-- @component
A component that draws nothing and runs what it is given while it initialises,
where a hook must be called.
-->
