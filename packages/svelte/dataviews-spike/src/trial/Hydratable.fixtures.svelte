<script lang="ts">
  import type { SourcePage } from "@canonical/dataviews-core";
  import { hydratable } from "svelte";

  let { loaded }: { loaded: { page: SourcePage<never> } } = $props();
  const { page } = hydratable("dataviews:machines", () => loaded);
</script>

<p>{page.rows.length}</p>
