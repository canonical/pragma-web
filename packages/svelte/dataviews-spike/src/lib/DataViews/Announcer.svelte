<script lang="ts">
  import type { Announcer } from "@canonical/dataviews-core/bindings";
  import readChannel from "../reactivity/readChannel.js";

  let { announcer }: { announcer: Announcer } = $props();

  // Lets it speak while it is mounted.
  $effect(() => announcer.observe());
</script>

<div
  class="ds data-views-announcer"
  aria-live="polite"
  aria-relevant="additions"
>
  {#each readChannel(announcer.state) as { id, words } (id)}
    <p>{words.join(" ")}</p>
  {/each}
</div>
