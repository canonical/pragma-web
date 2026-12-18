<script lang="ts">
  import Interactive from "./story.fixtures.svelte";
  import type { MultiSelectProps } from "./types.js";

  let props: MultiSelectProps = $props();
</script>

<Interactive {...props} />
<button type="button">Next control</button>
