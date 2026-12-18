<script lang="ts">
  import "./styles.css";
  import type { TooltipProps } from "./types.js";

  const componentCssClassName = "ds tooltip contrasted";

  let {
    ref = $bindable(),
    class: className,
    children,
    icon,
    isOpen = false,
    zIndex = 1000,
    maxWidth = "284px",
    position,
    ...rest
  }: TooltipProps = $props();
</script>

<div
  bind:this={ref}
  class={[componentCssClassName, className]}
  role="tooltip"
  aria-hidden={!isOpen}
  data-open={isOpen}
  data-placement={position}
  style:z-index={zIndex}
  style:max-width={maxWidth}
  {...rest}
>
  <div class="content">
    {#if icon}
      <span class="icon" aria-hidden="true">
        {@render icon()}
      </span>
    {/if}
    <span class="text">{@render children()}</span>
  </div>
</div>

<!-- @component
Displays tooltip content without positioning or interaction logic.

## Example Usage
```svelte
<Tooltip {...rest}>
  {#snippet icon()}
    <InformationIcon />
  {/snippet}
  Lorem ipsum dolor sit amet
</Tooltip>
```

@implements ds:global.component.tooltip
-->