<script lang="ts">
  import type { Announcer } from "@canonical/dataviews-core/bindings";
  import { readChannel } from "../../reactivity/index.js";
  import "@canonical/styles-dataviews/common/Announcer/styles.css";

  /** The core's announcer, which whoever draws this region observes. */
  const {
    announcer,
    atomic = false,
  }: {
    announcer: Announcer;
    /**
     * Draws a status region read whole, for an announcer that keeps only the
     * latest words, as a modal dialog's own does.
     */
    atomic?: boolean | undefined;
  } = $props();
</script>

<div class="ds data-views-announcer" role={atomic ? "status" : undefined} aria-atomic={atomic ? "true" : undefined} aria-live={atomic ? undefined : "polite"} aria-relevant={atomic ? undefined : "additions"}>
  {#each readChannel(announcer.state) as { id, words } (id)}<p>{words.join(" ")}</p>{/each}
</div>

<!-- @component
One root's polite live region, on the page and empty before it speaks. Each
announcement is added as a new element, and the others stand.

@implements ds:apps.subcomponent.data_views-announcer
-->
