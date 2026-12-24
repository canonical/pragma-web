<script lang="ts">
  import type { Snippet } from "svelte";
  import { rovingContext } from "../../lib/common/Roving/index.js";

  const {
    activeItem,
    children,
  }: {
    /** The control that holds the tab stop. */
    activeItem: string;
    /** The controls that share the stop. */
    children: Snippet;
  } = $props();

  const [, setRoving] = rovingContext;
  setRoving({
    get activeItem() {
      return activeItem;
    },
  });
</script>

{@render children()}

<!-- @component
Shares one tab stop among the controls inside, and draws no element of its
own: the host says which control holds the stop.
-->
