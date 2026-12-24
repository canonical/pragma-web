<script lang="ts">
  import type { FilterOptionsGridProps } from "../../types.js";
  import "@canonical/styles-dataviews/component/FilterOptions/common/Grid/styles.css";

  const {
    children,
    class: className,
    ...rest
  }: FilterOptionsGridProps = $props();
</script>

<div {...rest} class={["ds filter-options-grid", className]}>{@render children()}</div>

<!-- @component
A grid of filters, one per line: each filter's name in a fixed column, its
words beside it, so the words of every filter start on one edge. In a narrow
container each name stacks above its words. Reached as `FilterOptions.Grid`.
-->
