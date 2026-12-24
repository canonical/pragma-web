<script lang="ts">
  import type { Announcer } from "@canonical/dataviews-core/bindings";
  import { readChannel } from "../../reactivity/index.js";
  import "@canonical/styles-dataviews/common/Announcer/styles.css";

  /** The core's announcer, which whoever draws this region observes. */
  const { announcer }: { announcer: Announcer } = $props();
</script>

<div class="ds data-views-announcer" aria-live="polite" aria-relevant="additions">
  {#each readChannel(announcer.state) as { id, words } (id)}<p>{words.join(" ")}</p>{/each}
</div>

<!-- @component
One root's polite live region, on the page and empty before it speaks. Each
announcement is added as a new element, and the others stand.

@implements ds:apps.subcomponent.data_views-announcer
-->
