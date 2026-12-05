<script lang="ts">
  import { useIsMounted, useWindowFitment } from "../../hooks/index.js";
  import useTooltipState from "./hooks/useTooltipState.svelte.js";
  import Tooltip from "./Tooltip.svelte";
  import type { TooltipEngineProps } from "./types.js";
  import {
    supportsAnchorPositioning,
    toAnchorPlacement,
    toArrowStyle,
  } from "./utils/index.js";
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
  let messageElement = $state<HTMLSpanElement>();
  const placement = $derived(toAnchorPlacement(rest.preferredDirections));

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

  // Until it mounts the engine cannot tell what the browser supports, so the
  // server and first client render take the CSS placement, which the
  // stylesheet applies only where anchor positioning works. After mount the
  // script places a tooltip the stylesheet cannot: an aligned one, one moved
  // into `parentElement` (out of reach of its trigger's anchor name), one with
  // a gutter per edge, or any in a browser without anchor positioning.
  const mounted = useIsMounted();
  const anchored = $derived(
    !mounted.current ||
      (placement.centred &&
        !parentElement &&
        !gutter.trim().includes(" ") &&
        supportsAnchorPositioning()),
  );

  // The fitment measures the message only when the script places it; while
  // CSS places it the fitment has no popup and stays idle.
  const fitment = useWindowFitment(
    () => ({ ...rest, distance, gutter, maxWidth, autoFit, isOpen }),
    {
      get targetRef() {
        return targetRef;
      },
      get popupRef() {
        return anchored ? undefined : messageElement;
      },
    },
  );

  // A scripted placement is revealed only once it has been resolved, so the
  // unpositioned first frame stays hidden and never paints at 0,0, and the
  // open transition always runs from an anchored spot.
  const isVisible = $derived(
    isOpen && (anchored || Boolean(fitment.bestPosition)),
  );

  // The open message is shown as a popover, in the top layer, so it escapes
  // clipping, scrolling and stacking ancestors without a portal.
  $effect(() => {
    const node = messageElement;
    if (!node || typeof node.showPopover !== "function") return;
    const isShown = node.matches(":popover-open");
    if (isVisible && !isShown) node.showPopover();
    if (!isVisible && isShown) node.hidePopover();
  });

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

  // The always-on arrow offset keeps the arrow pointing at the target centre
  // for every placement, not only when auto-fit clamps.
  const arrowStyle = $derived(toArrowStyle(fitment.arrowOffset));

  const tooltipStyle = $derived(
    (anchored
      ? [
          messageElementStyle,
          `max-width: ${maxWidth}`,
          `--tooltip-distance: ${distance}`,
          `--tooltip-gutter: ${gutter}`,
          `--tooltip-position-try-fallbacks: ${placement.fallbacks}`,
        ]
      : [messageElementStyle, fitment.popupPositionStyle, arrowStyle]
    )
      .filter(Boolean)
      .join("; "),
  );

  /**
   * Tracks the message element, and after mount moves it into a given
   * `parentElement`. Without one the message stays beside its target, so the
   * server and first client render agree.
   */
  const trackMessage = (node: HTMLSpanElement) => {
    messageElement = node;
    if (parentElement) parentElement.appendChild(node);
    return () => {
      messageElement = undefined;
      if (parentElement) node.remove();
    };
  };
</script>

<!--
  The wrapper forwards pointer and focus to the tooltip trigger. Focus
  listeners use `focusin`/`focusout`, so focus moving onto any element inside
  the target reveals the tooltip. The target snippet receives the reference to
  the tooltip, for the focusable element it describes. Once hydrated the area
  is marked so the stylesheet's script-free opening stands down. The markup is
  written without whitespace between tags, matching the React component's
  output.
-->
<!-- svelte-ignore a11y_no_static_element_interactions -->
<span class={[componentCssClassName, className]} {style} data-hydrated={mounted.current ? "" : undefined} onfocusin={handleFocus} onfocusout={handleBlur} onpointerdown={handlePointerDown} onpointerenter={handlePointerEnter} onpointerleave={handlePointerLeave}><span id={targetElementId} style={targetElementStyle} class={["target", targetElementClass]} bind:this={targetRef} aria-describedby={popupId}>{@render children({ "aria-describedby": popupId })}</span><Tooltip {@attach trackMessage} id={popupId} popover="manual" class={[anchored ? placement.side : fitment.bestPosition?.positionName, messageElementClass]} {icon} data-transition={tooltipState.skipTransition && !isOpen ? "none" : undefined} onpointerenter={handlePointerEnter} onpointerleave={handlePointerLeave} style={tooltipStyle} isOpen={isVisible}>{@render message()}</Tooltip></span>

<!-- @component
The tooltip engine: wraps a target with a hover/focus tooltip. It opens after
a delay on hover or keyboard focus, closes on pointer leave, blur or Escape,
keeps only one tooltip open at a time, and points the arrow at the target.
Touch input never opens it. It is the Svelte form of the React `withTooltip` higher-order
component: `children` is the target and the `message` snippet is the tooltip
content, which stays reactive.

The `children` snippet receives `{ "aria-describedby" }`; spread it onto the
focusable element so the tooltip is announced as its description.

The message is rendered beside the target, on the server too, as a manual
popover that is shown in the top layer while open. Without JavaScript the
stylesheet opens it while the target is hovered or holds focus. CSS anchor
positioning tethers it to the target where the browser supports it;
elsewhere, and for aligned placements or a `parentElement`, the window
fitment places it by script.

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
