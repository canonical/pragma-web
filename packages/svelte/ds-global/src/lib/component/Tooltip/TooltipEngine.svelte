<script lang="ts" module>
  import { ChainingManager } from "./utils/index.js";

  const chainingManager = new ChainingManager();
</script>

<script lang="ts">
  import type { Attachment } from "svelte/attachments";
  import { createAttachmentKey } from "svelte/attachments";
  import { isEventTargetInElement } from "../../utils/index.js";
  import type {
    TooltipEngineProps,
    TooltipPreferredDirection,
  } from "./types.js";
  import { Tooltip } from "./index.js";
  import {
    useDelayedOpen,
    useTooltipPosition,
  } from "./utils/index.js";
  import { onMount } from "svelte";

  const DEFAULT_PREFERRED_DIRECTIONS: TooltipPreferredDirection[] = [
    "block-start",
    "block-end",
    "inline-start",
    "inline-end",
  ];

  let {
    id: idProp,
    class: className,
    trigger,
    children,
    open: openOverride,
    direction,
    onshow,
    onhide,
    onpointerenter,
    onpointerleave,
    preferredDirections = DEFAULT_PREFERRED_DIRECTIONS,
    autoFit = true,
    activateDelay = 400,
    deactivateDelay = 400,
    distance = "16px", 
    gutter = "24px",
    closeOnEscape = true,
    style,
    ...rest
  }: TooltipEngineProps = $props();

  const fallbackId = $props.id();
  const id = $derived(idProp || fallbackId);
  let tooltipRef = $state<HTMLDivElement>();
  let triggerRef = $state<HTMLElement>();

  let isTriggerFocused = $state(false);
  let isTriggerHovered = $state(false);
  let isTooltipHovered = $state(false);
  const open = $derived(
    isTriggerFocused || isTriggerHovered || isTooltipHovered,
  );

  const listenersTriggerAttachment: Attachment<HTMLElement> = (element) => {
    triggerRef = element;
    const abortController = new AbortController();
    // A tap focuses the trigger, and touch must not open the tooltip, so focus following a touch press is ignored until blur.
    let lastPointerType: string | null = null;
    element.addEventListener(
      "pointerdown",
      (e) => {
        lastPointerType = e.pointerType;
      },
      { signal: abortController.signal },
    );
    element.addEventListener(
      "pointerenter",
      (e) => {
        if (e.pointerType === "touch") return;
        isTriggerHovered = true;
      },
      { signal: abortController.signal },
    );
    element.addEventListener(
      "pointerleave",
      (e) => {
        if (e.pointerType === "touch") return;
        // Check if hover moved to the tooltip, to avoid any flicker before `pointerenter` on the tooltip is fired and handled
        if (isEventTargetInElement(e.relatedTarget, tooltipRef)) {
          isTooltipHovered = true;
        }
        isTriggerHovered = false;
      },
      { signal: abortController.signal },
    );
    element.addEventListener(
      "focus",
      (e) => {
        if (lastPointerType !== "touch") isTriggerFocused = true;
      },
      { signal: abortController.signal },
    );
    element.addEventListener(
      "blur",
      (e) => {
        lastPointerType = null;
        isTriggerFocused = false;
      },
      { signal: abortController.signal },
    );
    return () => {
      triggerRef = undefined;
      abortController.abort();
      isTriggerHovered = false;
      isTriggerFocused = false;
    };
  };

  const tooltipOnpointerenter: typeof onpointerenter = (e) => {
    onpointerenter?.(e);
    if (e.pointerType === "touch") return;
    isTooltipHovered = true;
  };

  const tooltipOnpointerleave: typeof onpointerleave = (e) => {
    onpointerleave?.(e);
    if (e.pointerType === "touch") return;
    // Check if hover moved to the trigger, to avoid any flicker before `pointerenter` on the trigger is fired and handled
    if (isEventTargetInElement(e.relatedTarget, triggerRef))
      isTriggerHovered = true;
    isTooltipHovered = false;
  };

  const distanceAsPixelsNumber = $derived(
    Number.parseInt(distance, 10) || 0,
  );

  const {
    tooltipPosition,
    getTooltipPlacement,
  } = useTooltipPosition(
    // Start positioning even before the tooltip is actually shown (`delayedOpen`)
    () => openOverride ?? (open || getDelayedOpen()),
    () => triggerRef,
    () => tooltipRef,
    () => preferredDirections,
    () => autoFit,
    () => distanceAsPixelsNumber,
    () => gutter,
    () => direction,
  );

  const { getDelayedOpen, getSkipExitTransition, closeImmediately } =
    useDelayedOpen(
      () => openOverride === undefined && open,
      () => activateDelay,
      () => deactivateDelay,
      chainingManager,
      () => onshow,
      () => onhide,
    );

  let mounted = $state(false);
  onMount(() => {
    mounted = true;
  });
</script>

<svelte:window
  onkeydown={(event) => {
    if (event.key === "Escape" && closeOnEscape && openOverride === undefined) {
      // If escape is pressed, close the tooltip no matter what caused it to open
      isTriggerFocused = false;
      isTriggerHovered = false;
      isTooltipHovered = false;
      closeImmediately();
    }
  }}
/>

{@render trigger({
  "aria-describedby": id,
  [createAttachmentKey()]: listenersTriggerAttachment,
})}

<!-- TODO: Render the tooltip in a using `popover` API to avoid clipping issues -->
{#if mounted}
  <Tooltip
    bind:ref={tooltipRef}
    {id}
    class={className}
    isOpen={openOverride ?? getDelayedOpen()}
    style={`${style ?? ""}; top: ${tooltipPosition.top}; left: ${tooltipPosition.left}; --distance-to-trigger: ${distanceAsPixelsNumber}px;`}
    onpointerenter={tooltipOnpointerenter}
    onpointerleave={tooltipOnpointerleave}
    position={getTooltipPlacement()}
    data-transition={getSkipExitTransition() ? "none" : undefined}
    {...rest}
    >
    {@render children()}
  </Tooltip>
{/if}

<!-- @component
`Tooltip`s are non-interactive elements that aim to provide additional information about a specific element or action.

Tooltip requires JavaScript to function correctly. If JavaScript is disabled, the tooltip content will not be accessible.
TODO(no-js): Investigate how to handle tooltips without JavaScript.

The tooltip enables "chaining" while it is visible, including during its `deactivateDelay`. If another tooltip's trigger is hovered or focused during this time, it bypasses `activateDelay` and the previous tooltip closes immediately without an exit transition.

## Example Usage
```svelte
  <TooltipEngine preferredDirections={["block-start", "block-end"]} activateDelay={500} autoFit={false}>
  {#snippet trigger(triggerProps)}
    <Button {...triggerProps}>Hover or focus me</Button>
  {/snippet}
  I am a tooltip!
</TooltipEngine>
```

@implements ds:global.component.tooltip_wrapper
-->
