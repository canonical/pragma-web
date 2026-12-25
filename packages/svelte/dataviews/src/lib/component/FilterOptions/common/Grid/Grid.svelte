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
A grid of filters, one per line: each filter's name in a fixed column on the
left, its words beside it, so the words of every filter start on one edge. In
a narrow container each name stacks above its words. It is reached as
**FilterOptions.Grid**.

It is private to the package: the query bar draws it, and no entry exports
it.
-->
