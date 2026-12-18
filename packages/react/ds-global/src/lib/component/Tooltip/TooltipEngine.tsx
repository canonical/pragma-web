import {
  type CSSProperties,
  cloneElement,
  type FocusEvent,
  isValidElement,
  type PointerEvent,
  type ReactElement,
  useCallback,
  useEffect,
  useId,
  useLayoutEffect,
  useRef,
  useState,
} from "react";
import { createPortal } from "react-dom";
import {
  type DisableableElement,
  useIsMounted,
  useWindowFitment,
} from "../../hooks/index.js";
import useTooltipState from "./hooks/useTooltipState.js";
import Tooltip from "./Tooltip.js";
import type { TooltipEngineProps } from "./types.js";

import "./styles.css";

const componentCssClassName = "ds tooltip-area";

const useClientLayoutEffect =
  typeof window === "undefined" ? useEffect : useLayoutEffect;

type SpacingTier = "site" | "docs" | "app";

const spacingTierOf = (element: Element | null): SpacingTier => {
  const owner = element?.closest(".app, .docs, .site");
  if (owner?.classList.contains("app")) return "app";
  if (owner?.classList.contains("docs")) return "docs";
  return "site";
};

const isDisabled = (event: { target: EventTarget }) =>
  Boolean((event.target as DisableableElement)?.disabled);

/**
 * The tooltip engine: wraps a target element with a hover/focus tooltip. It
 * opens after a delay on hover or keyboard focus, closes on pointer leave,
 * blur or Escape, keeps only one tooltip open at a time, portals the message
 * to the client only, positions it against the target span, and points the
 * arrow. Touch input never opens it.
 * {@link withTooltip} builds on this; render it directly when the message
 * must follow prop state (e.g. a toggle whose tooltip names the current
 * action).
 *
 * `import { TooltipEngine } from "@canonical/react-ds-global";`
 */
const TooltipEngine = ({
  children,
  style,
  className,
  Message,
  icon,
  open: openProp,
  isOpen: isOpenProp,
  activateDelay,
  deactivateDelay,
  onShow,
  onHide,
  onEnter,
  onLeave,
  onFocus,
  onBlur,
  closeOnEscape = true,
  closeOnOutsideClick: _closeOnOutsideClick,
  returnFocus: _returnFocus,
  distance = "16px",
  gutter = "24px",
  autoFit = true,
  targetElementId,
  targetElementClassName,
  targetElementStyle,
  messageElementClassName,
  messageElementStyle,
  parentElement,
  ...props
}: TooltipEngineProps): ReactElement => {
  const isServer = typeof window === "undefined";
  const popupId = useId();
  const {
    isOpen: isOpenInternal,
    skipTransition,
    scheduleShow,
    scheduleHide,
    hide,
  } = useTooltipState({
    activateDelay,
    deactivateDelay,
    onShow,
    onHide,
  });

  // `open` (or the `isOpen` alias) makes the tooltip controlled: a boolean
  // overrides hover/focus so the tooltip stays in the given state.
  const controlledOpen = openProp ?? isOpenProp;
  const isControlled = typeof controlledOpen === "boolean";
  const isOpen = isControlled ? controlledOpen : isOpenInternal;

  const { targetRef, popupRef, popupPositionStyle, bestPosition, arrowOffset } =
    useWindowFitment({
      ...props,
      distance,
      gutter,
      autoFit,
      isOpen,
    });

  // The pointer that last pressed the trigger. A tap focuses the trigger, and
  // touch input must not open the tooltip, so focus that follows a touch press
  // is ignored until the trigger blurs.
  const lastPointerType = useRef<string | null>(null);

  const handlePointerDown = useCallback((event: PointerEvent) => {
    lastPointerType.current = event.pointerType;
  }, []);

  const handlePointerEnter = useCallback(
    (event: PointerEvent) => {
      if (isServer || event.pointerType === "touch" || isDisabled(event)) {
        return;
      }
      if (!isControlled) scheduleShow();
      onEnter?.(event);
    },
    [isServer, isControlled, scheduleShow, onEnter],
  );

  const handlePointerLeave = useCallback(
    (event: PointerEvent) => {
      if (isServer || event.pointerType === "touch" || isDisabled(event)) {
        return;
      }
      if (!isControlled) scheduleHide();
      onLeave?.(event);
    },
    [isServer, isControlled, scheduleHide, onLeave],
  );

  const handleFocus = useCallback(
    (event: FocusEvent) => {
      if (isServer) return;
      if (!isControlled && lastPointerType.current !== "touch") scheduleShow();
      onFocus?.(event);
    },
    [isServer, isControlled, scheduleShow, onFocus],
  );

  const handleBlur = useCallback(
    (event: FocusEvent) => {
      if (isServer) return;
      lastPointerType.current = null;
      if (!isControlled) scheduleHide();
      onBlur?.(event);
    },
    [isServer, isControlled, scheduleHide, onBlur],
  );

  // Escape closes the tooltip without moving focus.
  useEffect(() => {
    if (isServer || isControlled || !closeOnEscape || !isOpen) return;

    const handleEscape = (event: KeyboardEvent) => {
      if (event.key === "Escape") hide();
    };

    document.addEventListener("keydown", handleEscape);
    return () => document.removeEventListener("keydown", handleEscape);
  }, [isServer, isControlled, closeOnEscape, isOpen, hide]);

  // The message is portalled to the client only. Rendering it on the server (or
  // on the first client render) would differ from the post-mount portal output
  // and force a hydration mismatch + full re-mount â€” which resets the fitment
  // refs to null and re-triggers the unpositioned first frame. Deferring to a
  // mounted gate makes the server and first client render identical (nothing
  // at the call site); the tooltip mounts once, cleanly, after hydration.
  const mounted = useIsMounted();
  const [spacingTier, setSpacingTier] = useState<SpacingTier | null>(null);

  // Measure the hidden popup in the trigger's tier before the first reveal.
  // Read the committed trigger because the portal can live in another tier.
  useClientLayoutEffect(() => {
    const tier = spacingTierOf(targetRef.current);
    if (tier !== spacingTier) setSpacingTier(tier);
  });

  useClientLayoutEffect(() => {
    const target = targetRef.current;
    if (!isOpen || !target) return;

    // Product shells can switch tiers outside React, even when the target
    // has a fixed size. Only this trigger's ancestors can change its tier.
    const observer = new MutationObserver(() => {
      setSpacingTier(spacingTierOf(target));
    });
    for (
      let ancestor: HTMLElement | null = target;
      ancestor;
      ancestor = ancestor.parentElement
    ) {
      observer.observe(ancestor, {
        attributes: true,
        attributeFilter: ["class"],
      });
    }
    return () => observer.disconnect();
  }, [isOpen, targetRef]);

  // The always-on arrow offset keeps the arrow pointing at the target centre
  // for every placement, not only when auto-fit clamps.
  const arrowStyle: CSSProperties = arrowOffset
    ? {
        [arrowOffset.axis === "x"
          ? "--tooltip-arrow-offset-left"
          : "--tooltip-arrow-offset-top"]: `${arrowOffset.offset}px`,
      }
    : {};

  // The description is announced from the focusable trigger itself, so a
  // single element child is given the reference directly, merged with any it
  // already carries.
  const target = isValidElement<{ "aria-describedby"?: string }>(children)
    ? cloneElement(children, {
        "aria-describedby": [children.props["aria-describedby"], popupId]
          .filter(Boolean)
          .join(" "),
      })
    : children;

  const TooltipMessageElement = (
    <Tooltip
      id={popupId}
      className={[
        spacingTier,
        bestPosition?.positionName,
        messageElementClassName,
      ]
        .filter(Boolean)
        .join(" ")}
      icon={icon}
      data-transition={skipTransition && !isOpen ? "none" : undefined}
      // Moving the pointer onto the tooltip keeps it open.
      onPointerEnter={handlePointerEnter}
      onPointerLeave={handlePointerLeave}
      ref={popupRef}
      style={{
        ...popupPositionStyle,
        maxWidth: "var(--tooltip-max-width)",
        ...messageElementStyle,
        ...arrowStyle,
      }}
      // Reveal only once a position has been resolved. Until `bestPosition`
      // exists the popup would render at the fallback top:0/left:0 with no
      // placement class (and so no arrow); gating the reveal on it means that
      // unpositioned frame stays `visibility:hidden` and never paints â€” no
      // visible 0,0 flash, and the open transition always runs from an
      // anchored spot.
      isOpen={isOpen && Boolean(bestPosition)}
    >
      {Message}
    </Tooltip>
  );

  return (
    // biome-ignore lint/a11y/noStaticElementInteractions: the wrapper forwards pointer/focus to the tooltip trigger
    <span
      className={[componentCssClassName, className].filter(Boolean).join(" ")}
      style={style}
      onFocus={handleFocus}
      onBlur={handleBlur}
      onPointerDown={handlePointerDown}
      onPointerEnter={handlePointerEnter}
      onPointerLeave={handlePointerLeave}
    >
      <span
        id={targetElementId}
        style={targetElementStyle}
        className={["target", targetElementClassName].filter(Boolean).join(" ")}
        ref={targetRef}
        aria-describedby={popupId}
      >
        {target}
      </span>
      {/*
        The tooltip is portalled out of the flow (so it escapes scrollable or
        clipping ancestors) and only after mount, so SSR and the first client
        render agree (both emit nothing here).
      */}
      {mounted && spacingTier
        ? createPortal(TooltipMessageElement, parentElement || document.body)
        : null}
    </span>
  );
};

export default TooltipEngine;
