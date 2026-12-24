<script lang="ts">
  import chipsContext from "./chipsContext.js";
  import type { QueryChipsProps } from "./types.js";
  import "@canonical/styles-dataviews/group/QueryChips/styles.css";

  const {
    label,
    children,
    class: className,
    ...rest
  }: QueryChipsProps = $props();

  const [getHolder, setHolder, hasHolder] = chipsContext;
  // A query input around the list counts the chips it holds.
  const outer = hasHolder() ? getHolder() : undefined;
  setHolder({ listed: true, hold: () => outer?.hold() ?? (() => {}) });
</script>

<!-- The explicit role keeps the list's semantics where a browser drops them once its bullets are removed. -->
<!-- svelte-ignore a11y_no_redundant_roles -->
<ul {...rest} role="list" aria-label={label} class={["ds query-chips", className]}>{@render children()}</ul>

<!-- @component
The set of clauses that narrow a collection, each shown as one query chip. It
lays the chips out in a wrapping row and gives the set one accessible name.
It holds query chips and nothing else: each chip inside draws itself as one
item of the list.

@implements ds:global_dataviews.group.query_chips
-->
