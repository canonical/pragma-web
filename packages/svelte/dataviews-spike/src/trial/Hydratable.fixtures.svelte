<script lang="ts">
  import { hydratable } from "svelte";
  import type { LoadedPage } from "./createLoadedSource.js";

  let { loaded }: { loaded: LoadedPage<never> } = $props();
  const { page } = hydratable("dataviews:machines", () => loaded);
</script>

<p>{page.rows.length}</p>
