<script lang="ts">
  import { useIsMounted, useWindowFitment } from "../../hooks/index.js";
  import useTooltipState from "./hooks/useTooltipState.svelte.js";
  import Tooltip from "./Tooltip.svelte";
  import type { TooltipEngineProps } from "./types.js";
  import "./styles.css";

  const componentCssClassName = "ds tooltip-area";

  const {
    children,
    style,
    class: className,
    message,
    icon,
    open,
    isOpen: isOpenProp,
    activateDelay,
    deactivateDelay,
    onshow,
    onhide,
    onenter,
    onleave,
    onfocus,
    onblur,
    closeOnEscape = true,
    closeOnOutsideClick: _closeOnOutsideClick,
    returnFocus: _returnFocus,
    distance = "16px",
    gutter = "24px",
    maxWidth = "284px",
    autoFit = true,
    targetElementId,
    targetElementClass,
    targetElementStyle,
    messageElementClass,
    messageElementStyle,
    parentElement,
    ...rest
  }: TooltipEngineProps = $props();

  const isServer = typeof window === "undefined";
  const popupId = $props.id();
  let targetRef = $state<HTMLSpanElement>();
  let popupRef = $state<HTMLDivElement>();

  const tooltipState = useTooltipState(() => ({
    activateDelay,
    deactivateDelay,
    onshow,
    onhide,
  }));

  // `open` (or the `isOpen` alias) makes the tooltip controlled: a boolean
  // overrides hover/focus so the tooltip stays in the given state.
  const controlledOpen = $derived(open ?? isOpenProp);
  const isControlled = $derived(typeof controlledOpen === "boolean");
  const isOpen = $derived(
    isControlled ? Boolean(controlledOpen) : tooltipState.isOpen,
  );

  const fitment = useWindowFitment(
    () => ({ ...rest, distance, gutter, maxWidth, autoFit, isOpen }),
    {
      get targetRef() {
        return targetRef;
      },
      get popupRef() {
        return popupRef;
      },
    },
  );

  /** Whether the event came from a disabled element, which never opens it. */
  const isDisabled = (event: Event) =>
    Boolean((event.target as HTMLButtonElement | null)?.disabled);

  // The pointer that last pressed the trigger. A tap focuses the trigger, and
  // touch input must not open the tooltip, so focus that follows a touch press
  // is ignored until the trigger blurs.
  let lastPointerType: string | null = null;

  const handlePointerDown = (event: PointerEvent) => {
    lastPointerType = event.pointerType;
  };

  const handlePointerEnter = (event: PointerEvent) => {
    if (isServer || event.pointerType === "touch" || isDisabled(event)) return;
    if (!isControlled) tooltipState.scheduleShow();
    onenter?.(event);
  };

  const handlePointerLeave = (event: PointerEvent) => {
    if (isServer || event.pointerType === "touch" || isDisabled(event)) return;
    if (!isControlled) tooltipState.scheduleHide();
    onleave?.(event);
  };

  const handleFocus = (event: FocusEvent) => {
    if (!isControlled && lastPointerType !== "touch") {
      tooltipState.scheduleShow();
    }
    onfocus?.(event);
  };

  const handleBlur = (event: FocusEvent) => {
    lastPointerType = null;
    if (!isControlled) tooltipState.scheduleHide();
    onblur?.(event);
  };

  // Escape closes the tooltip without moving focus.
  $effect(() => {
    if (isControlled || !closeOnEscape || !isOpen) return;
    const handleEscape = (event: KeyboardEvent) => {
      if (event.key === "Escape") tooltipState.hide();
    };
    document.addEventListener("keydown", handleEscape);
    return () => document.removeEventListener("keydown", handleEscape);
  });

  // The message is portalled on the client only. Rendering it on the server
  // (or on the first client render) would differ from the post-mount output
  // and mismatch hydration. Deferring to a mounted gate makes the server and
  // first client render identical (nothing at the call site); the tooltip
  // mounts once, cleanly, after hydration.
  const mounted = useIsMounted();

  // The always-on arrow offset keeps the arrow pointing at the target centre
  // for every placement, not only when auto-fit clamps.
  const arrowStyle = $derived.by(() => {
    const offset = fitment.arrowOffset;
    if (!offset) return undefined;
    const property =
      offset.axis === "x"
        ? "--tooltip-arrow-offset-left"
        : "--tooltip-arrow-offset-top";
    return `${property}: ${offset.offset}px`;
  });

  const tooltipStyle = $derived(
    [messageElementStyle, fitment.popupPositionStyle, arrowStyle]
      .filter(Boolean)
      .join("; "),
  );

  /**
   * Moves the message into `parentElement` (default `document.body`), so it
   * escapes scrollable or clipping ancestors, and tracks it as the popup.
   */
  const movePopupToParent = (node: HTMLDivElement) => {
    (parentElement ?? document.body).appendChild(node);
    popupRef = node;
    return () => {
      popupRef = undefined;
      node.remove();
    };
  };
</script>

<!--
  The wrapper forwards pointer and focus to the tooltip trigger. Focus
  listeners use `focusin`/`focusout`, so focus moving onto any element inside
  the target reveals the tooltip. The target snippet receives the reference to
  the tooltip, for the focusable element it describes. The markup is written
  without whitespace between tags, matching the React component's output.
-->
<!-- svelte-ignore a11y_no_static_element_interactions -->
<span class={[componentCssClassName, className]} {style} onfocusin={handleFocus} onfocusout={handleBlur} onpointerdown={handlePointerDown} onpointerenter={handlePointerEnter} onpointerleave={handlePointerLeave}><span id={targetElementId} style={targetElementStyle} class={["target", targetElementClass]} bind:this={targetRef} aria-describedby={popupId}>{@render children({ "aria-describedby": popupId })}</span>{#if mounted.current}<Tooltip {@attach movePopupToParent} id={popupId} class={[fitment.bestPosition?.positionName, messageElementClass]} {icon} data-transition={tooltipState.skipTransition && !isOpen ? "none" : undefined} onpointerenter={handlePointerEnter} onpointerleave={handlePointerLeave} style={tooltipStyle} isOpen={isOpen && Boolean(fitment.bestPosition)}>{@render message()}</Tooltip>{/if}</span>

<!-- @component
The tooltip engine: wraps a target with a hover/focus tooltip. It opens after
a delay on hover or keyboard focus, closes on pointer leave, blur or Escape,
keeps only one tooltip open at a time, portals the message on the client only,
positions it against the target span, and points the arrow. Touch input never
opens it. It is the Svelte form of the React `withTooltip` higher-order
component: `children` is the target and the `message` snippet is the tooltip
content, which stays reactive.

The `children` snippet receives `{ "aria-describedby" }`; spread it onto the
focusable element so the tooltip is announced as its description.

The message is revealed only once a position has been resolved, so the
unpositioned first frame stays hidden and never paints at 0,0.

`import { TooltipEngine } from "@canonical/svelte-ds-global";`

## Example Usage
```svelte
<TooltipEngine>
  {#snippet message()}Copy to clipboard{/snippet}
  {#snippet children(target)}
    <Button importance="tertiary" {...target}>Copy</Button>
  {/snippet}
</TooltipEngine>
```

@implements ds:global.component.tooltip_wrapper
-->
