<script lang="ts">
  import { columns } from "./columns.js";

  let { words }: { words: Promise<string> } = $props();
  const verb = await words;
</script>
<columns.Content column="act">
  {#snippet cell({ record })}{verb} {record.name}{/snippet}
</columns.Content>
