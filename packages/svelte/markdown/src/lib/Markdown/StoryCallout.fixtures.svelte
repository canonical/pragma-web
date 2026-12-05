<script lang="ts">
  import { Announcement } from "@canonical/svelte-ds-global";
  import type { MarkdownTagProps } from "../types.js";

  // A call-out a text may place: `<Callout heading="…">…</Callout>`.
  const { heading, children }: MarkdownTagProps = $props();
</script>

<Announcement
  criticality="information"
  heading={typeof heading === "string" ? heading : undefined}
>{@render children?.()}</Announcement>
