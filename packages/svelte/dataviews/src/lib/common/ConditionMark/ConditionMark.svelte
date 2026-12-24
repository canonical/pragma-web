<script lang="ts">
  import type { ClassValue } from "svelte/elements";
  import type { Condition } from "./types.js";
  import "@canonical/styles-dataviews/common/ConditionMark/styles.css";

  const {
    condition,
    class: className,
  }: {
    /** What the clause asserts about a record. */
    condition: Condition;
    class?: ClassValue | undefined;
  } = $props();
</script>

<span class={["ds condition-mark", className]} data-condition={condition} aria-hidden="true"></span>

<!-- @component
The mark of a condition, such as `≠` for an exclusion, in the text colour and
hidden from assistive technology: the words beside it say what it shows.
-->
