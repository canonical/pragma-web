<script lang="ts">
  import { humanizeNumber } from "@canonical/ds-utils";
  import "@canonical/styles-ds-global/component/Badge/styles.css";

  const {
    value,
    title,
  }: {
    /** The count; below none, none shows. */
    value: number;
    /** The count in words, which whoever draws the badge also speaks. */
    title: string;
  } = $props();

  const shown = $derived(
    humanizeNumber(Math.max(0, value), { overflowIndicator: "+" }).displayValue,
  );
</script>

<span {title} class="ds badge" aria-hidden="true">{shown}</span>

<!-- @component
The markup of the design system's badge, which the Svelte design system does
not offer yet, over the shared sheet. It is hidden from assistive technology:
the control it stands in says the count in words.
-->
