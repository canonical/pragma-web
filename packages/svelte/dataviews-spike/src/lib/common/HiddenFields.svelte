<script lang="ts">
  let { spelled, omit }: { spelled: string | null; omit: readonly string[] } =
    $props();
  const fields = $derived(
    [...new URLSearchParams(spelled ?? "")].filter(
      ([name]) => !omit.includes(name),
    ),
  );
</script>

{#each fields as [name, value], at (at)}
  <input type="hidden" {name} {value} />
{/each}
