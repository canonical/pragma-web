<script lang="ts">
  import type { SVGAttributes } from "svelte/elements";
  import "./icon.css";

  // The React Icon's markup: the Svelte library has no `.ds.icon` yet.
  let { icon, ...rest }: { icon: string } & SVGAttributes<SVGSVGElement> =
    $props();
  const isLabelled = $derived(Boolean(rest["aria-label"]));
</script>

<svg
  xmlns="http://www.w3.org/2000/svg"
  viewBox="0 0 16 16"
  class="ds icon"
  role={isLabelled ? "img" : undefined}
  aria-hidden={isLabelled ? undefined : true}
  {...rest}
>
  <use href={`/icons/${icon}.svg#${icon}`} />
</svg>
