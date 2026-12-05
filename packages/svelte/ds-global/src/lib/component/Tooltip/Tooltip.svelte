<script lang="ts">
  import type { TooltipProps } from "./types.js";
  import "./styles.css";

  // The `contrasted` surface makes the tooltip invert against the ambient theme
  // for greater contrast against its context.
  const componentCssClassName = "ds tooltip contrasted";

  const {
    children,
    icon,
    class: className,
    style,
    isOpen = false,
    zIndex,
    ...rest
  }: TooltipProps = $props();
</script>

<!--
  Native attributes (id, attachments, popover, onpointerenter, …) are spread
  first; the design-system attributes (role, aria-hidden, class) come after so
  they win. The root is a `<span>` so the tooltip can render inside its
  trigger's phrasing content; `aria-hidden` drives its visibility from the
  stylesheet. The icon+text row lives in an inner wrapper so the arrow
  pseudo-elements on the outer box are never flex items (which would displace
  them). The markup is written without whitespace between tags, matching the
  React component's output.
-->
<span
  {...rest}
  class={[componentCssClassName, className]}
  role="tooltip"
  aria-hidden={!isOpen}
  {style}
  style:z-index={zIndex}
><span class="content">{#if icon}<span class="icon" aria-hidden="true">{@render icon()}</span>{/if}<span class="text">{@render children()}</span></span></span>

<!-- @component
The Tooltip renders the message part of a tooltip. It has no interactivity or
positioning logic and is generally consumed through `TooltipEngine`.

`import { Tooltip } from "@canonical/svelte-ds-global";`

## Example Usage
```svelte
<Tooltip isOpen class="top">Lorem ipsum dolor sit amet</Tooltip>
```

@implements ds:global.component.tooltip
-->
