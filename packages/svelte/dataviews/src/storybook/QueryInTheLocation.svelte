<script lang="ts">
  import type { NavigationAdapter } from "@canonical/dataviews-core";
  import { createSubscriber } from "svelte/reactivity";

  const {
    navigation,
  }: {
    /** The location whose query is shown. */
    navigation: NavigationAdapter;
  } = $props();

  const follow = $derived(createSubscriber(navigation.subscribe));
  const query = $derived.by(() => {
    follow();
    return navigation.read().toString();
  });
</script>

<p><output aria-label="Location">/machines?{query}</output></p>

<!-- @component
The query a location carries, shown the way an address bar would.
-->
